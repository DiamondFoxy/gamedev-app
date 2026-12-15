// Content check: every Tutorial task, Chapter step and Glossary term must have
// ① what, ② where (all engine tabs + breadcrumbs, or a "not available" note),
// ③ how, and ④ questions. Unverified locations must be listed for review.
// Usage: node scripts/check-instruction-coverage.mjs [--write-review]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { courses } from "../src/features/chapters/catalog.ts";
import {
  engineIds,
  engineNames,
  itemProblems,
} from "../src/features/learning/structured.ts";

const root = "content/learning";
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const load = (folder) =>
  readdirSync(join(root, folder))
    .filter((name) => name.endsWith(".json"))
    .map((name) => read(join(root, folder, name)));
const { lessons, glossary } = read("src/features/learning/device-data.json");
const groups = [
  [
    "Tutorial tasks",
    load("tutorials"),
    lessons.flatMap((l) => l.steps.map((_, i) => `${l.id}-s${i + 1}`)),
  ],
  [
    "Chapter steps",
    load("chapters"),
    courses.flatMap((c) => c.topics.map((_, i) => `${c.id}-${i + 1}`)),
  ],
  ["Glossary terms", load("glossary"), glossary.map((term) => term.id)],
];

let failed = false;
let questions = 0;
const unverified = [];
for (const [label, items, expected] of groups) {
  const ids = new Set(items.map((item) => item.id));
  const missing = expected.filter((id) => !ids.has(id));
  let complete = 0;
  for (const item of items) {
    const problems = itemProblems(item);
    if (problems.length) {
      failed = true;
      console.error(`✗ ${item.kind} ${item.id}: ${problems.join("; ")}`);
    } else complete++;
    questions += item.questions?.length ?? 0;
    for (const engine of engineIds)
      if (item.where?.[engine] && !item.where[engine].verified)
        unverified.push({ item, engine });
  }
  for (const id of missing)
    console.error(`✗ ${label}: ${id} still uses the old format`);
  failed ||= missing.length > 0;
  console.log(`${label}: ${complete}/${expected.length} in the new structure`);
}
if (glossary.length < 40) {
  failed = true;
  console.error("✗ At least 40 glossary terms are required.");
}
console.log(`Questions: ${questions}`);
console.log(
  `Unverified engine locations (⚠ Check in your version): ${unverified.length}`,
);

const reviewFile = "ENGINE_INSTRUCTIONS_REVIEW.md";
const rows = unverified
  .map(
    ({ item, engine }) =>
      `| ${item.kind} | \`${item.id}\` | ${item.title.replaceAll("|", "/")} | ${engineNames[engine]} | ${item.where[
        engine
      ].breadcrumb
        .map((trail) => trail.join(" ▸ "))
        .join(" then ")
        .replaceAll("|", "/")} |`,
  )
  .sort();
const review = `# Engine instruction review

Every Tutorial task, Chapter step and Glossary term uses the same four sections:
① What · ② Where · ③ How · ④ Questions. Content lives in \`content/learning/<kind>/<id>.json\`
and is generated from \`scripts/learning-content/\`.

## How locations were checked

Locations, menu paths, components, nodes and APIs were written against the official
documentation for Unity 6 LTS (6000.0), Unreal Engine 5.4 and Godot 4.3, and our own
Visual Editor source (\`src/features/create\`). They were **not** clicked through in installed
editors. Entries that depend on a menu label that has moved between versions, an optional
package or plugin, or a detail that could not be confirmed in the documentation are marked
\`verified: false\`. The app shows them with **⚠ Check in your version**.

Where an engine has no direct equivalent, the tab says so and names the closest alternative
(\`available: false\`).

## Still to check in an installed editor (${rows.length})

| Kind | ID | Item | Engine | Location |
| ---- | -- | ---- | ------ | -------- |
${rows.join("\n")}

Regenerate this list with \`pnpm content:check --write-review\`.
`;
if (process.argv.includes("--write-review")) {
  writeFileSync(reviewFile, review);
  console.log(`Wrote ${reviewFile} (${rows.length} items).`);
} else {
  // Compare table rows without the padding Prettier adds to align columns.
  const cells = (row) =>
    row
      .split("|")
      .map((cell) => cell.trim())
      .join("|");
  const current = new Set(
    readFileSync(reviewFile, "utf8").split(/\r?\n/).map(cells),
  );
  const listed = rows.filter((row) => !current.has(cells(row)));
  if (listed.length) {
    failed = true;
    console.error(
      `✗ ${listed.length} unverified locations are not listed in ${reviewFile}. Run pnpm content:check --write-review.`,
    );
  }
}
if (failed) process.exitCode = 1;
