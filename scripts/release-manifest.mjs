import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";

const [root, output] = process.argv.slice(2);
const { GITHUB_REPOSITORY } = process.env;
const GITHUB_REF_NAME = process.env.GITHUB_REF_NAME?.replace(
  /-rebuild\.\d+$/,
  "",
);
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const changelog = existsSync("CHANGELOG.md")
  ? readFileSync("CHANGELOG.md", "utf8").split(/^## /m).slice(1)
  : [];
const notes =
  changelog
    .find(
      (section) => section.split("\n")[0].trim().split(/\s+/)[0] === version,
    )
    ?.split("\n")
    .slice(1)
    .join("\n")
    .trim() ?? "";
if (!root || !output || !GITHUB_REPOSITORY || GITHUB_REF_NAME !== "v" + version)
  throw new Error(
    "The release tag must match package.json (v" + version + ").",
  );
mkdirSync(output, { recursive: true });
const base =
  "https://github.com/" +
  (process.env.RELEASE_REPOSITORY || GITHUB_REPOSITORY) +
  "/releases/download/" +
  GITHUB_REF_NAME +
  "/";
const platforms = {};
for (const entry of globSync("**/*", { cwd: root })) {
  const file = entry.replaceAll("\\", "/");
  if (!/\.(apk|aab|deb|exe|msi|sig|appimage|tar\.gz|zip)$/i.test(file))
    continue;
  if (/-debug\.apk$/i.test(file)) continue;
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
  if (installer) {
    const signature = readFileSync(join(root, file), "utf8").trim();
    if (!signature) throw new Error("Empty updater signature for " + file);
    if (!existsSync(join(root, file.slice(0, -4))))
      throw new Error("Missing updater installer for " + file);
    platforms[installer] = {
      url: base + name.slice(0, -4),
      signature,
    };
  }
}
for (const platform of [
  "windows-x86_64-nsis",
  "windows-x86_64-msi",
  "linux-x86_64-appimage",
  "linux-aarch64-appimage",
]) {
  if (!platforms[platform])
    throw new Error("Missing signed updater asset for " + platform);
}
platforms["windows-x86_64"] = platforms["windows-x86_64-nsis"];
platforms["linux-x86_64"] = platforms["linux-x86_64-appimage"];
platforms["linux-aarch64"] = platforms["linux-aarch64-appimage"];
writeFileSync(
  join(output, "latest.json"),
  JSON.stringify(
    { version, notes, pub_date: new Date().toISOString(), platforms },
    null,
    2,
  ) + "\n",
);

const downloads = {};
for (const [key, file] of Object.entries({
  "windows-portable-x86_64": `app_${version}_x64-standalone.exe`,
  "debian-x86_64": `app_${version}_amd64.deb`,
  "debian-aarch64": `app_${version}_arm64.deb`,
  android: `app_${version}.apk`,
})) {
  const assetPath = join(output, file);
  if (existsSync(assetPath))
    downloads[key] = {
      url: base + file,
      sha256: createHash("sha256")
        .update(readFileSync(assetPath))
        .digest("hex"),
    };
}
writeFileSync(
  join(output, "update.json"),
  JSON.stringify(
    { version, minimumVersion: "0.9.1", notes, critical: false, downloads },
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
