import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const output = resolve(process.argv[2] ?? "github-content-export");
const source = async (path) => JSON.parse(await readFile(path, "utf8"));
const { paths, lessons, glossary } = await source(
  "src/features/learning/device-data.json",
);
const exercises = await source("src/features/lab/device-exercises.json");
const guide = await source("src/features/help/guide.strings.json");
const glossaryQuestions = await source(
  "src/features/learning/glossary-questions.json",
);
for (const term of glossary) {
  if (glossaryQuestions[term.id]) term.questions = glossaryQuestions[term.id];
}
const collider = await source("src/features/learning/collider.engines.json");
const brief = await source("src/features/learning/collider.brief.json");
Object.assign(
  glossary.find((term) => term.id === "sprite"),
  await source("src/features/learning/sprite.instructions.json"),
);
Object.assign(
  glossary.find((term) => term.id === "collider"),
  {
    engines: collider,
    brief: brief.glossary,
  },
);
Object.assign(
  lessons.find((lesson) => lesson.id === "unity-2d-starter-path-1").steps[0],
  {
    engines: collider,
    brief: brief.tutorial,
  },
);
const files = new Map([
  ["content/ui/strings.json", { guide }],
  ["content/glossary.json", glossary],
  [
    "content/chapters/2d-4.json",
    {
      id: "2d-4",
      brief: brief.chapter,
      engines: collider,
      questions: await source("src/features/chapters/collision-questions.json"),
    },
  ],
  [
    "content/settings.json",
    { pricing: { currency: "BHD", symbol: "BD", monthly: 7.5, yearly: 55.8 } },
  ],
]);
for (const [folder, rows] of [
  ["paths", paths],
  ["lessons", lessons],
  ["codelab", exercises],
]) {
  for (const row of rows) {
    if (!/^[a-z\d-]+$/i.test(row.id)) throw Error("Invalid content ID");
    files.set("content/" + folder + "/" + row.id + ".json", row);
  }
}
const hashes = {};
for (const [path, value] of files) {
  const file = join(output, path);
  const bytes = JSON.stringify(value, null, 2) + "\n";
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, bytes);
  hashes[path] = createHash("sha256").update(bytes).digest("hex");
}
await writeFile(
  join(output, "content/manifest.json"),
  JSON.stringify({ version: 7, sha256: hashes }, null, 2) + "\n",
);
console.log("Exported " + files.size + " public content files to " + output);
