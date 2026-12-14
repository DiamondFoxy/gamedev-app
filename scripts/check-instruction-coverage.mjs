import { readFileSync } from "node:fs";
import { courses } from "../src/features/chapters/catalog.ts";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const { lessons, glossary } = read("src/features/learning/device-data.json");
const requiredEngines = ["visual", "unity", "unreal", "godot"];
const present = (value) =>
  typeof value === "string" ? value.trim().length > 0 : Boolean(value?.length);
const complete = (entry) =>
  present(entry.description) &&
  present(entry.setup) &&
  present(entry.steps) &&
  requiredEngines.every((engine) =>
    entry.engines?.some(
      (guide) =>
        guide.engine === engine &&
        present(guide.where) &&
        present(guide.steps) &&
        present(guide.check),
    ),
  );
const groups = {
  "Tutorial steps": lessons.flatMap((lesson) => lesson.steps),
  Chapters: courses.flatMap((course) => course.topics),
  "Glossary terms": glossary,
};
let incomplete = false;
for (const [label, entries] of Object.entries(groups)) {
  const count = entries.filter(complete).length;
  console.log(`${label}: ${count}/${entries.length} complete`);
  incomplete ||= count < entries.length;
}
if (incomplete) process.exitCode = 1;
