import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { unzipSync, zipSync } from "fflate";

const args = process.argv.slice(2);
const draft = args[0] === "--draft";
const stage6 = args[0] === "--stage6";
if (existsSync(".env")) process.loadEnvFile(".env");
const ids =
  args.length >= 3 && !draft
    ? args.slice(0, 3)
    : [process.env.SECTION, process.env.STREAM, process.env.LEADER_ID];
if (
  !draft &&
  !stage6 &&
  !ids.every((value, index) =>
    [/^\d{3}$/, /^\d+$/, /^\d{9}$/][index].test(value ?? ""),
  )
) {
  throw Error(
    "Set SECTION (3 digits), STREAM (digits only) and LEADER_ID (9 digits) in .env.",
  );
}
const recordsPath = args[draft || stage6 ? 1 : args.length >= 3 ? 3 : 0];
let testers = 0;
if (recordsPath) {
  const records = JSON.parse(readFileSync(recordsPath, "utf8"));
  testers = new Set(
    records
      .filter(
        (record) =>
          record.consent === true &&
          record.demo === false &&
          typeof record.tester === "string" &&
          record.tester.trim() &&
          record.tasks?.length === 6 &&
          record.sus?.length === 10,
      )
      .map((record) => record.tester.trim().toLowerCase()),
  ).size;
}
if (testers < 5)
  console.warn(
    "Fewer than five real tester sessions were supplied. The research report is incomplete.",
  );
if (stage6) {
  const { packageStage6 } = await import("./stage6-package.mjs");
  await packageStage6(testers, recordsPath);
  process.exit(0);
}
const destination = resolve(
  draft ? "MVP_Submission_DRAFT.zip" : ids.join("_") + ".zip",
);
const files = globSync("**/*", { cwd: "MVP_Evidence", withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => resolve(entry.parentPath, entry.name));
if (!files.length)
  throw Error("Run pnpm mvp:evidence before packaging the submission.");
const root = resolve("MVP_Evidence");
const entries = Object.fromEntries(
  files.map((path) => [
    "MVP Evidence/" + path.slice(root.length + 1).replaceAll("\\", "/"),
    readFileSync(path),
  ]),
);
entries["MVP Evidence/SUBMISSION_STATUS.txt"] = new TextEncoder().encode(
  (draft
    ? "Draft: the team submission identifiers have not been supplied.\n"
    : "") + `Distinct consented tester codes supplied: ${testers}.\n`,
);
writeFileSync(destination, zipSync(entries, { level: 0 }));
const verified = unzipSync(readFileSync(destination));
for (const [name, original] of Object.entries(entries)) {
  const restored = verified[name];
  if (!restored || !Buffer.from(restored).equals(original))
    throw Error("ZIP verification failed for " + name);
  console.log(name);
}
console.log("Verified " + Object.keys(verified).length + " readable entries.");
console.log(destination);
