import { makeExercises, makeQuestions } from "./seed-checks.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const read = (name) =>
  readFileSync(new URL("../content/" + name, import.meta.url), "utf8")
    .trim()
    .split(/\r?\n/);
const slug = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
const paths = read("paths.txt").map((line, position) => {
  const [title, category, description, exercises, unlock] = line.split("|");
  const id = slug(title);
  const count = exercises.split(";").length;
  // "gems" courses are unlocked only with reward gems, on every plan.
  const reward = unlock === "gems";
  const pro = !reward && count >= 4;
  const lessons = exercises.split(";").map((exercise, index) => {
    const [title, text] = exercise.split(":");
    const code =
      title === "Variables and state"
        ? "int score = 0;\nbool roundEnded = false;\nscore += 10;"
        : "";
    return {
      id: id + "-" + (index + 1),
      path_id: id,
      title,
      position: index,
      duration: 12 + index * 3,
      pro,
      steps: [
        {
          title: "Try it",
          text,
          image: "",
          code,
          language: code ? "csharp" : "plaintext",
        },
        {
          title: "Review your result",
          text:
            "Run the exercise for " +
            title.toLowerCase() +
            " twice. Record what you expect, compare it with what happens, and change one thing based on your observations.",
          image: "",
          code: "",
          language: "plaintext",
        },
      ],
      quiz: {
        question: "How can you verify your result in “" + title + "”?",
        choices: [
          "Assume the first result is correct",
          "Compare what happens with an expectation",
          "Add unrelated features first",
        ],
        answer: 1,
      },
      video: "",
    };
  });
  return {
    id,
    title,
    category,
    description,
    pro,
    position,
    difficulty: pro || reward ? "Intermediate" : "Beginner",
    cover: "",
    ...(reward ? { reward: true } : {}),
    lessons,
  };
});
const glossary = read("glossary.txt")
  .flatMap((line) => {
    const [category, items] = line.split("|");
    return items.split(";").map((item) => {
      const [term, definition] = item.split("=");
      return {
        id: slug(term),
        term,
        definition: definition + ".",
        category,
        image: "",
      };
    });
  })
  .sort((a, b) => a.term.localeCompare(b.term));
const summaries = paths.map(({ lessons, ...path }) => ({
  ...path,
  lessons: lessons.map(({ id, path_id, title, position, duration, pro }) => ({
    id,
    path_id,
    title,
    position,
    duration,
    pro,
  })),
}));
const lessons = paths.flatMap((path) => path.lessons);
const exercises = makeExercises();
const questions = makeQuestions(paths, exercises);
const quote = (value) => "'" + String(value).replaceAll("'", "''") + "'";
const sql = (table, rows) =>
  rows
    .map((row) => {
      const cols = Object.keys(row);
      const values = Object.entries(row).map(([key, v]) =>
        v === null
          ? "null"
          : typeof v === "object" ||
              (table === "knowledge_questions" && key === "answer")
            ? quote(JSON.stringify(v)) + "::jsonb"
            : typeof v === "string"
              ? quote(v)
              : String(v),
      );
      return (
        "insert into public." +
        table +
        " (" +
        cols.join(",") +
        ") values (" +
        values.join(",") +
        ") on conflict (id) do nothing;"
      );
    })
    .join("\n");
mkdirSync(new URL("../src/features/learning", import.meta.url), {
  recursive: true,
});
mkdirSync(new URL("../supabase", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../src/features/learning/guest-data.json", import.meta.url),
  JSON.stringify(
    { paths: summaries, lessons: lessons.filter((l) => !l.pro), glossary },
    null,
    2,
  ) + "\n",
);
writeFileSync(
  new URL("../supabase/seed.sql", import.meta.url),
  sql(
    "paths",
    paths.map((path) =>
      Object.fromEntries(
        Object.entries(path).filter(
          ([key]) => key !== "lessons" && key !== "reward",
        ),
      ),
    ),
  ) +
    "\n" +
    sql("lessons", lessons) +
    "\n" +
    sql("glossary", glossary) +
    "\n" +
    sql("lab_exercises", exercises) +
    "\n" +
    sql("knowledge_questions", questions) +
    "\n",
);

mkdirSync(new URL("../src/features/knowledge", import.meta.url), {
  recursive: true,
});
mkdirSync(new URL("../src/features/lab", import.meta.url), { recursive: true });
const freeLessons = new Set(
  lessons.filter((lesson) => !lesson.pro).map((lesson) => lesson.id),
);
const freeTracks = new Set(
  exercises.filter((exercise) => !exercise.pro).map((exercise) => exercise.id),
);
writeFileSync(
  new URL("../src/features/knowledge/guest-questions.json", import.meta.url),
  JSON.stringify(
    questions.filter(
      (question) =>
        freeLessons.has(question.lesson_id) || freeTracks.has(question.lab_id),
    ),
    null,
    2,
  ) + "\n",
);
writeFileSync(
  new URL("../src/features/lab/guest-exercises.json", import.meta.url),
  JSON.stringify(
    exercises.map((exercise) =>
      exercise.pro
        ? (({ id, track, language, title, instructions, position, pro }) => ({
            id,
            track,
            language,
            title,
            instructions,
            position,
            pro,
          }))(exercise)
        : exercise,
    ),
    null,
    2,
  ) + "\n",
);

writeFileSync(
  new URL("../src/features/learning/device-data.json", import.meta.url),
  JSON.stringify({ paths: summaries, lessons, glossary }, null, 2) + "\n",
);
writeFileSync(
  new URL("../src/features/knowledge/device-questions.json", import.meta.url),
  JSON.stringify(questions, null, 2) + "\n",
);
writeFileSync(
  new URL("../src/features/lab/device-exercises.json", import.meta.url),
  JSON.stringify(exercises, null, 2) + "\n",
);
