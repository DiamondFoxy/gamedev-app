import { globSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { unzipSync, zipSync } from "fflate";

const args = process.argv.slice(2);
const draft = args.length === 0 || args[0] === "--draft";
const ids = draft ? [] : args.slice(0, 3);
if (
  !draft &&
  (ids.length !== 3 || !ids.every((value) => /^[a-zA-Z0-9-]+$/.test(value)))
) {
  throw Error(
    "Usage: pnpm submission:zip SECTION STREAM LEADER_ID [results.json]",
  );
}
const recordsPath = args[draft ? 1 : 3];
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
if (
  Object.keys(unzipSync(readFileSync(destination))).length !==
  Object.keys(entries).length
)
  throw Error("ZIP verification failed.");
console.log(destination);
