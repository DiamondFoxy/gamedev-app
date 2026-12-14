import { readFileSync } from "node:fs";
import { courses } from "../src/features/chapters/catalog.ts";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const { lessons, glossary } = read("src/features/learning/device-data.json");
const colliderBrief = read("src/features/learning/collider.brief.json");
const colliderEngines = read("src/features/learning/collider.engines.json");
const glossaryQuestions = read("src/features/learning/glossary-questions.json");
const collisionQuestions = read(
  "src/features/chapters/collision-questions.json",
);
for (const term of glossary) {
  if (glossaryQuestions[term.id]) term.questions = glossaryQuestions[term.id];
}
Object.assign(
  glossary.find((term) => term.id === "sprite"),
  read("src/features/learning/sprite.instructions.json"),
);
Object.assign(
  lessons.find((lesson) => lesson.id === "unity-2d-starter-path-1").steps[0],
  {
    brief: colliderBrief.tutorial,
    engines: colliderEngines,
  },
);
Object.assign(
  glossary.find((term) => term.id === "collider"),
  {
    brief: colliderBrief.glossary,
    engines: colliderEngines,
  },
);
const requiredEngines = ["visual", "unity", "unreal", "godot"];
const present = (value) =>
  typeof value === "string" ? value.trim().length > 0 : Boolean(value?.length);
const complete = (entry) =>
  present(entry.brief?.description) &&
  present(entry.brief?.setup) &&
  present(entry.brief?.steps) &&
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
  Chapters: courses.flatMap((course) =>
    course.topics.map((topic) =>
      course.id === "2d" && topic[0] === "Collisions"
        ? {
            brief: colliderBrief.chapter,
            engines: colliderEngines,
            questions: collisionQuestions,
          }
        : {},
    ),
  ),
  "Glossary terms": glossary,
};
let incomplete = false;
for (const [label, entries] of Object.entries(groups)) {
  const requiredQuestions = label === "Glossary terms" ? 2 : 3;
  const count = entries.filter(
    (entry) => complete(entry) && entry.questions?.length === requiredQuestions,
  ).length;
  const questionCount = entries.reduce(
    (total, entry) => total + (entry.questions?.length ?? 0),
    0,
  );
  console.log(
    `${label}: ${count}/${entries.length} complete, ${questionCount} structured questions`,
  );
  incomplete ||= count < entries.length;
}
if (incomplete) process.exitCode = 1;
