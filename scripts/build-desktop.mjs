import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

if (existsSync(".env")) process.loadEnvFile(".env");
const args = process.argv.slice(2);
if (process.env.TAURI_SIGNING_PRIVATE_KEY) {
  const config = spawnSync(process.execPath, ["scripts/updater-config.mjs"], {
    stdio: "inherit",
  });
  if (config.status !== 0) process.exit(config.status ?? 1);
  args.push("--config", "src-tauri/updater.release.json");
}
const result = spawnSync(
  process.execPath,
  ["node_modules/@tauri-apps/cli/tauri.js", "build", ...args],
  { stdio: "inherit" },
);
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
