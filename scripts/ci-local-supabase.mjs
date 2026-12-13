import { appendFileSync, readFileSync } from "node:fs";
const lines = readFileSync(process.argv[2], "utf8").split(/\r?\n/);
const config = Object.fromEntries(
  lines.flatMap((line) => {
    const match = /^([A-Z_]+)="?([^"]*)"?$/.exec(line.trim());
    return match ? [[match[1], match[2]]] : [];
  }),
);
const values = {
  VITE_SUPABASE_URL: config.API_URL,
  VITE_SUPABASE_ANON_KEY: config.ANON_KEY ?? config.PUBLISHABLE_KEY,
  E2E_SUPABASE_URL: config.API_URL,
  E2E_SUPABASE_SERVICE_ROLE_KEY: config.SERVICE_ROLE_KEY ?? config.SECRET_KEY,
};
for (const [key, value] of Object.entries(values)) {
  if (!value) throw new Error("Missing local Supabase setting " + key);
  if (key.includes("KEY")) console.log("::add-mask::" + value);
  appendFileSync(process.env.GITHUB_ENV, key + "=" + value + "\n");
}
