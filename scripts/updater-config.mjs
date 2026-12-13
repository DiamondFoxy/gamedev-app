import { writeFileSync } from "node:fs";
const { TAURI_UPDATER_PUBLIC_KEY: pubkey, TAURI_UPDATER_ENDPOINT: endpoint } =
  process.env;
if (!pubkey || !endpoint)
  throw new Error("Set TAURI_UPDATER_PUBLIC_KEY and TAURI_UPDATER_ENDPOINT.");
if (!endpoint.startsWith("https://"))
  throw new Error("Use an HTTPS updater endpoint.");
writeFileSync(
  "src-tauri/updater.release.json",
  JSON.stringify(
    {
      bundle: { createUpdaterArtifacts: true },
      plugins: { updater: { pubkey, endpoints: [endpoint] } },
    },
    null,
    2,
  ) + "\n",
);
