import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const [version] = process.argv.slice(2);
if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version ?? ""))
  throw new Error("Supply a stable version, for example pnpm release 0.9.5");

const read = (file) => readFileSync(file, "utf8");
const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
const tag = "v" + version;
const current = JSON.parse(read("package.json")).version;
const currentParts = current.split(".").map(Number);
const nextParts = version.split(".").map(Number);
const difference = nextParts
  .map((part, index) => part - currentParts[index])
  .find(Boolean);
if (difference === undefined ? version !== current : difference < 0)
  throw new Error("Use the current version or a higher stable version.");
if (git("status", "--porcelain"))
  throw new Error(
    "Commit or stash existing changes before preparing a release.",
  );
if (
  git("tag", "--list", tag) ||
  git("ls-remote", "--tags", "origin", "refs/tags/" + tag)
)
  throw new Error("The release tag already exists.");

execFileSync(process.execPath, ["scripts/check-instruction-coverage.mjs"], {
  stdio: "inherit",
});
const branch = git("symbolic-ref", "--short", "HEAD");
const cargoVersionCode =
  nextParts[0] * 1_000_000 + nextParts[1] * 1_000 + nextParts[2];
if (
  !Number.isSafeInteger(cargoVersionCode) ||
  cargoVersionCode < 1 ||
  cargoVersionCode > 2_100_000_000 ||
  nextParts[1] > 999 ||
  nextParts[2] > 999
)
  throw new Error("The version does not fit the Android version-code scheme.");

const changelog = read("CHANGELOG.md");
const sections = changelog.split(/^## /m);
const notes = sections
  .slice(1)
  .find((section) => section.split("\n")[0].trim() === version);
if (!notes?.split("\n").slice(1).join("\n").trim())
  throw new Error("Add the release notes to CHANGELOG.md under ## " + version);
const changes = new Map([
  [
    "package.json",
    read("package.json").replace(
      `"version": "${current}"`,
      `"version": "${version}"`,
    ),
  ],
  [
    "src-tauri/Cargo.toml",
    read("src-tauri/Cargo.toml").replace(
      `version = "${current}"`,
      `version = "${version}"`,
    ),
  ],
  [
    "src-tauri/Cargo.lock",
    read("src-tauri/Cargo.lock").replace(
      /(name = "game-dev-learning"\r?\nversion = ")\d+\.\d+\.\d+(")/,
      (_, before, after) => before + version + after,
    ),
  ],
  [
    "src-tauri/tauri.conf.json",
    read("src-tauri/tauri.conf.json").replace(
      /"versionCode": \d+/,
      '"versionCode": ' + cargoVersionCode,
    ),
  ],
]);
for (const [file, updated] of changes)
  if (updated !== read(file)) writeFileSync(file, updated);
git("add", "--", ...changes.keys(), "CHANGELOG.md");
execFileSync(
  "gitleaks",
  ["git", ".", "--staged", "--redact=100", "--no-banner"],
  { stdio: "inherit" },
);
if (git("diff", "--cached", "--name-only"))
  git("commit", "-m", "Release " + tag);
git("tag", "-a", tag, "-m", "Game Dev Learning " + tag);
git(
  "push",
  "--atomic",
  "origin",
  `HEAD:refs/heads/${branch}`,
  "refs/tags/" + tag,
);
console.log(
  "Pushed " +
    tag +
    ". Confirm publication and public-feed validation in GitHub Actions.",
);
