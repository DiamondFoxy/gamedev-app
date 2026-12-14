import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const fingerprints = [
  /\bgh[pousr]_[a-z\d]{30,}\b/i,
  /\bgithub_pat_[a-z\d_]{30,}\b/i,
  /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/,
  /\bGOCSPX-[A-Za-z0-9_-]{20,}\b/,
  /\bsk_(?:test|live)_[A-Za-z0-9]{20,}\b/,
];
if (existsSync(".env")) process.loadEnvFile(".env");
const known = [
  "GOOGLE_CLIENT_SECRET",
  "GITHUB_CLIENT_SECRET",
  "SESSION_SECRET",
  "CLOUDFLARE_API_TOKEN",
].flatMap((key) => {
  const value = process.env[key];
  return value && value.length >= 12 ? [value] : [];
});
const violations = [];
async function check(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) await check(path);
    if (entry.isFile()) {
      const body = await readFile(path, "utf8");
      if (
        fingerprints.some((pattern) => pattern.test(body)) ||
        known.some((value) => body.includes(value))
      )
        violations.push(path);
    }
  }
}
await check(process.argv[2] ?? "dist");
if (violations.length) {
  console.error("Credential pattern found in: " + violations.join(", "));
  process.exitCode = 1;
} else console.log("No credential or private-key patterns found.");
