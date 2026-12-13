import { readFileSync } from "node:fs";
export function makeExercises() {
  const counters = { unity: 0, unreal: 0, godot: 0, web: 0 };
  return readFileSync(
    new URL("../content/code-lab.txt", import.meta.url),
    "utf8",
  )
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [track, language, title, instructions, terms, solution, hint] =
        line.split("|");
      const position = counters[track]++;
      return {
        id: track + "-" + (position + 1),
        track,
        language,
        title,
        instructions,
        position,
        pro: track !== "web" && position >= 3,
        starter: (language === "gdscript" ? "# " : "// ") + instructions + "\n",
        tests: terms
          .split(",")
          .map((token) => ({ token, label: "Contains " + token })),
        hints: [hint],
        solution: solution.replaceAll("\\n", "\n"),
      };
    });
}
const order = [
  "Predict the result",
  "Run the exercise",
  "Compare the result with the prediction",
];
export function makeQuestions(paths, exercises) {
  const checks = paths.flatMap((path) =>
    path.lessons.flatMap((lesson) => {
      const common = {
        lesson_id: lesson.id,
        lab_id: null,
        topic: path.category,
      };
      const first = lesson.steps[0].text;
      const stepQuestions = [
        {
          id: lesson.id + "-s0",
          scope: "step",
          step_index: 0,
          position: 0,
          question_type: "multiple",
          prompt: "Which action belongs in this exercise?",
          options: [
            "Add a separate mechanic first",
            first,
            "Skip setup and test nothing",
          ],
          answer: first,
          explanation:
            "The listed action is the goal of this step. Complete it before making an unrelated change.",
        },
        {
          id: lesson.id + "-s1",
          scope: "step",
          step_index: 1,
          position: 0,
          question_type: "boolean",
          prompt:
            "Changing one thing at a time makes it easier to tell what changed the result.",
          options: ["True", "False"],
          answer: "True",
          explanation:
            "One controlled change gives you a result you can compare with your earlier run.",
        },
      ];
      const final = [
        {
          id: lesson.id + "-f0",
          scope: "final",
          step_index: null,
          position: 0,
          question_type: "multiple",
          prompt: lesson.quiz.question,
          options: lesson.quiz.choices,
          answer: lesson.quiz.choices[lesson.quiz.answer],
          explanation:
            "Comparing the observed result with a specific expectation tests the behavior directly.",
        },
        {
          id: lesson.id + "-f1",
          scope: "final",
          step_index: null,
          position: 1,
          question_type: "order",
          prompt: "Put the testing steps in the order you would use them.",
          options: [order[2], order[0], order[1]],
          answer: order,
          explanation:
            "Predict first, then run the exercise and compare the result with your prediction.",
        },
        {
          id: lesson.id + "-f2",
          scope: "final",
          step_index: null,
          position: 2,
          question_type: "boolean",
          prompt:
            "If your result differs from what you expect, record what happened before changing the exercise.",
          options: ["True", "False"],
          answer: "True",
          explanation:
            "A written observation gives you something specific to test when you revise the exercise.",
        },
      ];
      if (lesson.steps[0].code) {
        stepQuestions[0] = {
          ...stepQuestions[0],
          question_type: "code",
          prompt: "Fill in the missing code: int score = ___;",
          options: [],
          answer: "0",
          explanation:
            "Starting at 0 makes future additions to the score easier to test.",
        };
        final[2] = {
          ...final[2],
          question_type: "bug",
          prompt:
            "Find the bug: bool roundEnded = true;  // New round just started",
          options: [
            "The boolean starts as true",
            "The variable needs a decimal value",
            "The name must end with a number",
          ],
          answer: "The boolean starts as true",
          explanation:
            "A newly started round has not ended, so initialize roundEnded as false.",
        };
      }
      return [...stepQuestions, ...final].map((q) => ({ ...common, ...q }));
    }),
  );
  for (const exercise of exercises) {
    const token = exercise.tests[0].token;
    checks.push({
      id: "lab-" + exercise.id,
      lesson_id: null,
      lab_id: exercise.id,
      scope: "lab",
      step_index: null,
      position: 0,
      topic: exercise.track,
      question_type: "multiple",
      prompt: "Which element is part of the checks for this exercise?",
      options: [
        token,
        "An unrelated setup flag",
        "A second copy of the same file",
      ],
      answer: token,
      explanation:
        "The code checks look for " + token + " as one part of the exercise.",
    });
  }
  return checks;
}
