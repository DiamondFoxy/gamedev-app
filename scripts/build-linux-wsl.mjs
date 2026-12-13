import { spawnSync } from "node:child_process";

const checked = (exe, args, options = {}) =>
  spawnSync(exe, args, { encoding: "utf8", timeout: 12000, ...options });
const run = (exe, args) => {
  const result = spawnSync(exe, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
};
const docker = process.argv.includes("--wsl")
  ? null
  : checked("docker", ["info", "--format", "{{.OSType}}"]);
if (docker?.status === 0 && docker.stdout.trim() === "linux") {
  run(process.execPath, [
    "scripts/package-release.mjs",
    "docker",
    "deb,appimage",
  ]);
} else if (process.platform === "linux") {
  for (const target of ["deb", "appimage"]) {
    run(process.execPath, ["scripts/package-release.mjs", target]);
    if (process.exitCode) break;
  }
} else if (process.platform === "win32") {
  const listing = checked("wsl.exe", ["--list", "--quiet"]);
  const distributions = (listing.stdout ?? "")
    .replaceAll("\0", "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((name) => name.trim());
  const distro =
    distributions.find((name) => /^Debian$/i.test(name)) ??
    distributions.find((name) => /^Ubuntu(?:[-\s][\w.-]+)*$/i.test(name));
  if (!distro) {
    console.error(
      "Docker's Linux engine is unavailable and no Debian or Ubuntu WSL distribution was found. Run wsl --install -d Debian if this PC supports WSL, or use the tagged GitHub Actions build.",
    );
    process.exitCode = 1;
  } else {
    run("wsl.exe", [
      "--distribution",
      distro,
      "--cd",
      process.cwd(),
      "--exec",
      "bash",
      "scripts/build-linux-wsl.sh",
    ]);
  }
} else {
  console.error(
    "Use Docker in Linux-container mode or the tagged GitHub Actions build.",
  );
  process.exitCode = 1;
}
