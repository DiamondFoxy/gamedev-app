import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const fingerprints = [
  /\bgh[pousr]_[a-z\d]{30,}\b/i,
  /\bgithub_pat_[a-z\d_]{30,}\b/i,
  /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/,
];
const violations = [];
async function check(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) await check(path);
    if (entry.isFile()) {
      const body = await readFile(path, "utf8");
      if (fingerprints.some((pattern) => pattern.test(body)))
        violations.push(path);
    }
  }
}
await check(process.argv[2] ?? "dist");
if (violations.length) {
  console.error("Credential pattern found in: " + violations.join(", "));
  process.exitCode = 1;
} else console.log("No GitHub credential or private-key patterns found.");
