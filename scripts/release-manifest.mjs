import { createHash } from "node:crypto";
import {
  copyFileSync,
  globSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";

const [root, output] = process.argv.slice(2);
const { GITHUB_REPOSITORY, GITHUB_REF_NAME } = process.env;
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
if (!root || !output || !GITHUB_REPOSITORY || GITHUB_REF_NAME !== "v" + version)
  throw new Error(
    "The release tag must match package.json (v" + version + ").",
  );
mkdirSync(output, { recursive: true });
const base =
  "https://github.com/" +
  GITHUB_REPOSITORY +
  "/releases/download/" +
  GITHUB_REF_NAME +
  "/";
const platforms = {};
for (const entry of globSync("**/*", { cwd: root })) {
  const file = entry.replaceAll("\\", "/");
  if (!/\.(apk|aab|deb|exe|msi|sig|appimage|tar\.gz|zip)$/i.test(file))
    continue;
  const original = basename(file).replace(/[^a-zA-Z0-9._-]+/g, "-");
  const name =
    file.startsWith("game-dev-learning-linux-arm64/") &&
    !original.includes("arm64") &&
    !original.includes("aarch64")
      ? "arm64-" + original
      : original;
  copyFileSync(join(root, file), join(output, name));
  if (!file.endsWith(".sig")) continue;
  const arch = file.startsWith("game-dev-learning-linux-arm64/")
    ? "aarch64"
    : "x86_64";
  const installer =
    (/\.deb\.sig$/i.test(file) && "linux-" + arch + "-deb") ||
    (/\.appimage(?:\.tar\.gz)?\.sig$/i.test(file) &&
      "linux-" + arch + "-appimage") ||
    (/\.msi(?:\.zip)?\.sig$/i.test(file) && "windows-x86_64-msi") ||
    (/\.exe(?:\.zip)?\.sig$/i.test(file) && "windows-x86_64-nsis");
  if (installer)
    platforms[installer] = {
      url: base + name.slice(0, -4),
      signature: readFileSync(join(root, file), "utf8").trim(),
    };
}
if (Object.keys(platforms).length)
  writeFileSync(
    join(output, "latest.json"),
    JSON.stringify(
      { version, pub_date: new Date().toISOString(), platforms },
      null,
      2,
    ) + "\n",
  );

const checksums = globSync("*", { cwd: output })
  .filter((name) => name !== "SHA256SUMS.txt")
  .sort()
  .map(
    (name) =>
      createHash("sha256")
        .update(readFileSync(join(output, name)))
        .digest("hex") +
      "  " +
      name,
  );
writeFileSync(join(output, "SHA256SUMS.txt"), checksums.join("\n") + "\n");
