// Builds content/learning/<kind>/<id>.json from the authoring modules.
// Run: node scripts/learning-content/build.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  engines,
  engineShort,
  engineTitle,
  how,
  locationQuestion,
  orderQuestion,
  play,
  question,
  trail,
  where,
  arrange,
  hashOf,
} from "./common.mjs";
import { tutorials } from "./tutorials.mjs";
import { chapters } from "./chapters.mjs";
import { glossary } from "./glossary.mjs";
import { withMedia, withWhereMaps } from "./media.mjs";
import { coursePhotos } from "./engine-photos.mjs";
import {
  courses,
  chapterRewards,
} from "../../src/features/chapters/catalog.ts";

const root = "content/learning";
const data = JSON.parse(
  readFileSync("src/features/learning/device-data.json", "utf8"),
);
const output = [];
const engineEntries = (spec) =>
  Object.fromEntries(engines.map((engine) => [engine, spec[engine]]));
const fill = (spec) => ({
  where: Object.fromEntries(engines.map((e) => [e, where(spec[e])])),
  how: Object.fromEntries(engines.map((e) => [e, how(spec[e])])),
});
const rotate = (index, spec, avoid) => {
  const order = ["unity", "godot", "unreal", "visual"];
  for (let offset = 0; offset < order.length; offset++) {
    const engine = order[(index + offset) % order.length];
    if (engine !== avoid && !spec[engine].na && spec[engine].steps.length >= 3)
      return engine;
  }
  return order.find((engine) => engine !== avoid);
};
const missing = (kind, id) => {
  throw new Error(`No ${kind} content written for ${id}`);
};

// Gem-unlocked reward courses stay out of the older courses' quizzes and the
// glossary links, so those don't change or point at locked content.
const rewardLessons = new Set(
  data.lessons
    .filter((lesson) => data.paths.find((p) => p.id === lesson.path_id)?.reward)
    .map((lesson) => lesson.id),
);
const isReward = (id) => rewardLessons.has(id.replace(/-s\d+$/, ""));
// ---------- Tutorials: two tasks per lesson ----------
const allTutorialSpecs = data.lessons.map((lesson) => ({
  id: lesson.id + "-s1",
  ...(tutorials[lesson.id] ?? missing("tutorial", lesson.id)),
}));
data.lessons.forEach((lesson, index) => {
  const spec = allTutorialSpecs[index];
  const path = data.paths.find((item) => item.id === lesson.path_id);
  const previous = data.lessons[index - 1];
  const prereq =
    spec.pre ??
    (previous && previous.path_id === lesson.path_id
      ? [previous.title]
      : ["None"]);
  const first = rotate(index, spec);
  const second = rotate(index + 1, spec, first);
  output.push({
    id: spec.id,
    kind: "tutorial",
    title: `${lesson.title}: ${spec.task}`,
    parent: lesson.id,
    order: 1,
    what: {
      goal: spec.goal,
      why: spec.why,
      result: spec.result,
      image: path
        ? (coursePhotos[path.id] ?? `/learning/art/${path.id}.svg`)
        : "",
      difficulty: path?.difficulty ?? "Beginner",
      minutes: Math.max(5, Math.round(lesson.duration * 0.6)),
      reward: { xp: 15, gems: 2 },
      prerequisites: prereq,
    },
    ...fill(spec),
    questions: [
      question(spec.q),
      locationQuestion(
        spec.id,
        engineEntries(spec),
        first,
        isReward(spec.id)
          ? allTutorialSpecs
          : allTutorialSpecs.filter((other) => !isReward(other.id)),
      ),
      orderQuestion(engineEntries(spec), second),
    ],
    ...(spec.practice
      ? { practice: { label: spec.practice[0], to: spec.practice[1] } }
      : {}),
    links: [],
  });

  // The second task tests the result and changes one thing.
  const reviewId = lesson.id + "-s2";
  const review = Object.fromEntries(
    engines.map((engine) => {
      const source = spec[engine];
      const start = play[engine];
      const unavailable = source.na;
      return [
        engine,
        {
          ...start,
          ...(unavailable
            ? {
                na: `${engineTitle[engine][0].toUpperCase() + engineTitle[engine].slice(1)} has no direct equivalent for this task. ${source.na}`,
              }
            : {}),
          steps: [
            [
              `Write one sentence about what you expect to see: ${source.check}`,
              "Your notes",
            ],
            [
              `Start a test run with ${trail(start.at[0])}.`,
              trail(start.at[0]),
              { see: "The game runs and responds to input." },
            ],
            [
              "Repeat the action from the previous task and watch the result.",
              start.panel,
              { see: source.check },
            ],
            (() => {
              const edited =
                [...source.steps]
                  .reverse()
                  .find(
                    ([, location]) =>
                      !/\bPlay\b|Run |Your notes|Phone|Browser/.test(location),
                  )?.[1] ?? source.panel;
              return [
                `Stop the run and change one value you set in the previous task, in ${edited}.`,
                edited,
              ];
            })(),
            [
              "Run it again and write down what changed. Keep the version that plays better.",
              trail(start.at[0]),
            ],
          ],
          check: source.check,
          mistakes: [
            ...(source.mistakes ?? []).slice(0, 2),
            [
              "You changed several things at once and can’t tell which change helped.",
              "Undo back to the working version and change one value per run.",
            ],
          ],
        },
      ];
    }),
  );
  const reviewEngine = rotate(index + 2, review);
  const choiceEngine = rotate(index + 3, review, reviewEngine);
  const otherChecks = allTutorialSpecs
    .filter(
      (other) =>
        other.id !== spec.id && (isReward(spec.id) || !isReward(other.id)),
    )
    .map((other) => other[choiceEngine].check);
  const problem = spec[choiceEngine].mistakes?.[0]?.[0];
  const seeOptions = arrange(
    spec[choiceEngine].check,
    [
      ...(problem ? [problem] : []),
      otherChecks[hashOf(spec.id) % otherChecks.length],
    ],
    reviewId,
  );
  output.push({
    id: reviewId,
    kind: "tutorial",
    title: `${lesson.title}: Test and improve`,
    parent: lesson.id,
    order: 2,
    what: {
      goal: `Test your “${spec.task.toLowerCase()}” result and improve one thing.`,
      why: "Testing straight after you build something shows whether it works the way you planned. Changing one value per run tells you exactly which change made it better.",
      result: `A tested ${spec.task.toLowerCase()} result, plus one improvement you noted.`,
      image: path
        ? (coursePhotos[path.id] ?? `/learning/art/${path.id}.svg`)
        : "",
      difficulty: path?.difficulty ?? "Beginner",
      minutes: Math.max(5, Math.round(lesson.duration * 0.4)),
      reward: { xp: 15, gems: 2 },
      prerequisites: [`${lesson.title}: ${spec.task}`],
    },
    ...fill(review),
    questions: [
      {
        type: "choice",
        prompt: `In ${engineTitle[choiceEngine]}, what should you see when “${spec.task.toLowerCase()}” works?`,
        ...seeOptions,
        explanation: `Expected result: ${spec[choiceEngine].check}`,
        review: 3,
      },
      {
        type: "location",
        prompt: `In ${engineTitle[reviewEngine]}, where do you start a test run?`,
        ...arrange(
          trail(play[reviewEngine].at[0]),
          engines
            .filter((engine) => engine !== reviewEngine)
            .map((engine) => trail(play[engine].at[0]))
            .slice(hashOf(reviewId) % 2),
          reviewId + "play",
        ),
        explanation: `${engineTitle[reviewEngine][0].toUpperCase() + engineTitle[reviewEngine].slice(1)}: ${trail(play[reviewEngine].at[0])} (${play[reviewEngine].name}).`,
        review: 2,
      },
      {
        type: "order",
        prompt: "Put the testing routine in order.",
        options: [
          "Write what you expect to see",
          "Start a test run",
          "Compare the result with what you expected",
          "Change one value and run again",
        ],
        correct: 0,
        explanation:
          "Expect, run, compare, then change one value. Changing one value per run shows which change made the difference.",
        review: 1,
      },
    ],
    ...(spec.practice
      ? { practice: { label: spec.practice[0], to: spec.practice[1] } }
      : {}),
    links: [],
  });
});

// ---------- Chapters ----------
const chapterSpecs = courses.flatMap((course) =>
  course.topics.map((topic, index) => ({
    id: `${course.id}-${index + 1}`,
    topic,
    course,
    ...(chapters[`${course.id}-${index + 1}`] ??
      missing("chapter", `${course.id}-${index + 1}`)),
  })),
);
chapterSpecs.forEach((spec, index) => {
  const [title, concept, , correct, distractor, difficulty] = spec.topic;
  const [xp, gems] = chapterRewards[difficulty];
  const first = rotate(index, spec);
  const second = rotate(index + 1, spec, first);
  const choice = arrange(
    correct,
    [distractor, spec.distractor2 ?? "Nothing; it happens automatically"],
    spec.id,
  );
  output.push({
    id: spec.id,
    kind: "chapter",
    title,
    parent: spec.course.id,
    order: index,
    what: {
      goal: spec.goal,
      why: spec.why ?? concept,
      result: spec.result,
      image: "",
      difficulty,
      minutes: spec.minutes ?? 15,
      reward: { xp, gems },
      prerequisites:
        spec.pre ?? (index % 8 ? [chapterSpecs[index - 1].topic[0]] : ["None"]),
    },
    ...fill(spec),
    questions: [
      {
        type: "choice",
        prompt: spec.prompt,
        ...choice,
        explanation: concept,
        review: 1,
      },
      locationQuestion(spec.id, engineEntries(spec), first, chapterSpecs),
      orderQuestion(engineEntries(spec), second),
    ],
    ...(spec.practice
      ? { practice: { label: spec.practice[0], to: spec.practice[1] } }
      : {}),
    links: [],
  });
});

// ---------- Glossary ----------
const termSpecs = data.glossary.map((term) => ({
  ...term,
  ...(glossary[term.id] ?? missing("glossary", term.id)),
}));
termSpecs.forEach((spec, index) => {
  const others = termSpecs.filter((other) => other.id !== spec.id);
  const sameCategory = others.filter(
    (other) => other.category === spec.category,
  );
  const pool = [...sameCategory, ...others];
  const offset = hashOf(spec.id) % pool.length;
  const definitions = [...pool.slice(offset), ...pool.slice(0, offset)].map(
    (other) => other.definition,
  );
  const engine = rotate(index, spec);
  // Link tutorials and chapters that mention the term or an engine's name for it.
  const names = [
    spec.term,
    ...engines.filter((e) => !spec[e].na).map((e) => spec[e].name),
  ]
    .map((name) =>
      name
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, " ")
        .trim(),
    )
    .filter(
      (name) =>
        name.length > 3 && !/^(play|node|project|build|export)/.test(name),
    );
  const haystack = (item) =>
    [
      item.title,
      item.what.goal,
      ...engines.map((e) => item.where[e].name),
      ...engines.flatMap((e) => item.how[e].steps.map((step) => step.action)),
    ]
      .join(" ")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ");
  const links = output
    .filter(
      (item) =>
        item.kind !== "glossary" &&
        item.id.endsWith("-s2") === false &&
        !isReward(item.id),
    )
    .map((item) => ({ item, text: haystack(item) }))
    .filter(({ text }) =>
      names.some((name) => new RegExp(`\\b${name}s?\\b`).test(text)),
    )
    .map(({ item }) => item.id)
    .slice(0, 6);
  output.push({
    id: spec.id,
    kind: "glossary",
    title: spec.term,
    parent: spec.category,
    order: index,
    what: {
      goal: spec.definition,
      why: spec.why,
      result: "",
      image: spec.image ?? "",
      difficulty: "Beginner",
      minutes: 3,
      reward: { xp: 5, gems: 1 },
      prerequisites: [],
    },
    ...fill(spec),
    questions: [
      {
        type: "choice",
        prompt: `What is ${/^[aeiou]/i.test(spec.term) ? "an" : "a"} ${spec.term.toLowerCase()}?`,
        ...arrange(spec.definition, definitions, spec.id),
        explanation: `${spec.term}: ${spec.definition}`,
        review: 0,
      },
      locationQuestion(spec.id, engineEntries(spec), engine, termSpecs),
    ],
    links: [...new Set([...(spec.links ?? []), ...links])],
  });
});

// ---------- Write ----------
rmSync(root, { recursive: true, force: true });
const folders = {
  tutorial: "tutorials",
  chapter: "chapters",
  glossary: "glossary",
};
for (const item of output) {
  const folder = join(root, folders[item.kind]);
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, item.id + ".json"),
    JSON.stringify(withWhereMaps(withMedia(item)), null, 2) + "\n",
  );
}
writeFileSync(
  join(root, "index.json"),
  JSON.stringify(
    output.map(({ id, kind, title, parent, order, where }) => ({
      id,
      kind,
      title,
      parent,
      order,
      // Engine names and location chips, so search finds "Box Collider 2D" or "Add Component".
      search: [
        ...new Set(
          Object.values(where).flatMap((entry) => [
            entry.name,
            ...entry.breadcrumb.flat(),
          ]),
        ),
      ].join(" "),
    })),
    null,
    2,
  ) + "\n",
);
const count = (kind) => output.filter((item) => item.kind === kind).length;
console.log(
  `Wrote ${output.length} items: ${count("tutorial")} tutorial tasks, ${count("chapter")} chapter steps, ${count("glossary")} glossary terms.`,
);
void engineShort;
