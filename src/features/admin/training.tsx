import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Status } from "../../components/ui";
import { backend, checked } from "../../services/supabase";
import {
  evaluate,
  type Answer,
  type Question,
  type QuestionType,
} from "../knowledge/model";
import { QuestionCard } from "../knowledge/screen";
import {
  languages,
  tracks,
  type Exercise,
  type Language,
  type Rule,
  type Track,
} from "../lab/model";
import { useAdminActions, type Dataset } from "./data";
import { Editor, NumberField, Text, Toggle } from "./forms";

export function TrainingAdmin({
  mode,
  data,
}: {
  mode: "questions" | "exercises";
  data: Dataset;
}) {
  const [selected, setSelected] = useState("");
  const table = mode === "questions" ? "knowledge_questions" : "lab_exercises";
  const list = useQuery({
    queryKey: ["admin", mode],
    queryFn: () =>
      checked(
        backend().from(table).select("*").order("position").order("id"),
      ) as Promise<(Question | Exercise)[]>,
  });
  const exercises = useQuery({
    queryKey: ["admin", "exercise-select"],
    enabled: mode === "questions",
    queryFn: () =>
      checked(
        backend().from("lab_exercises").select("id,title").order("position"),
      ) as Promise<{ id: string; title: string }[]>,
  });
  const [search, setSearch] = useState("");
  const rows =
    list.data?.filter((item) =>
      ("prompt" in item ? item.prompt : item.title)
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) ?? [];
  const current = list.data?.find((row) => row.id === selected);
  return (
    <div className="admin-columns">
      <Card>
        <div className="row">
          <h2>
            {mode === "questions"
              ? "Knowledge Questions"
              : "Code Lab Exercises"}
          </h2>
          <Button onClick={() => setSelected("")}>New</Button>
        </div>
        <Text label="Find content" value={search} set={setSearch} />
        {list.isError && <Status error>{list.error.message}</Status>}
        <div className="stack admin-list">
          {rows.map((item) => (
            <Button
              key={item.id}
              aria-pressed={item.id === selected}
              onClick={() => setSelected(item.id)}
            >
              {item.position + 1}. {"prompt" in item ? item.prompt : item.title}
            </Button>
          ))}
        </div>
      </Card>
      {mode === "questions" ? (
        <QuestionEditor
          key={selected}
          value={current && "prompt" in current ? current : undefined}
          data={data}
          exercises={exercises.data ?? []}
          cleared={() => setSelected("")}
        />
      ) : (
        <LabEditor
          key={selected}
          value={current && "starter" in current ? current : undefined}
          cleared={() => setSelected("")}
        />
      )}
    </div>
  );
}
function slug(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 55) +
    "-" +
    crypto.randomUUID().slice(0, 8)
  );
}
function QuestionEditor({
  value,
  data,
  exercises,
  cleared,
}: {
  value?: Question;
  data: Dataset;
  exercises: { id: string; title: string }[];
  cleared: () => void;
}) {
  const [row, set] = useState<Question>(
    value ?? {
      id: "",
      lesson_id: data.lessons[0]?.id ?? null,
      lab_id: null,
      scope: "step",
      step_index: 0,
      position: 0,
      topic: "",
      question_type: "multiple",
      prompt: "",
      options: [],
      answer: "",
      explanation: "",
    },
  );
  const [options, setOptions] = useState(row.options.join("\n"));
  const [answer, setAnswer] = useState(
    Array.isArray(row.answer) ? row.answer.join("\n") : (row.answer ?? ""),
  );
  const [preview, setPreview] = useState(false);
  const actions = useAdminActions();
  const selectedLesson = data.lessons.find((item) => item.id === row.lesson_id);
  const asOptions = options
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const question: Question = {
    ...row,
    options: asOptions,
    answer:
      row.question_type === "order"
        ? answer
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean)
        : answer.trim(),
  };
  const patch = (part: Partial<Question>) => set({ ...row, ...part });
  return (
    <Editor
      title={value ? "Edit question" : "New question"}
      save={async () => {
        if (
          (question.scope === "lab" && !question.lab_id) ||
          (question.scope !== "lab" && !question.lesson_id)
        )
          throw new Error("Choose a lesson or Code Lab exercise.");
        if (
          question.scope === "step" &&
          (selectedLesson?.steps.length ?? 0) <= (question.step_index ?? 0)
        )
          throw new Error("Choose a step within the lesson.");
        if (question.question_type === "order") {
          const ordered = question.answer as string[];
          if (
            asOptions.length < 2 ||
            new Set(asOptions).size !== asOptions.length ||
            ordered.length !== asOptions.length ||
            asOptions.some((option) => !ordered.includes(option))
          )
            throw new Error(
              "Include each unique option once in the answer order.",
            );
        } else if (
          question.question_type !== "code" &&
          !asOptions.includes(question.answer as string)
        )
          throw new Error("The answer must exactly match a choice.");
        if (question.scope === "final" && !value) {
          const rows = await checked(
            backend()
              .from("knowledge_questions")
              .select("id")
              .eq("lesson_id", question.lesson_id)
              .eq("scope", "final"),
          );
          if ((rows?.length ?? 0) >= 5)
            throw new Error("A final quiz can contain up to five questions.");
        }
        await checked(
          backend()
            .from("knowledge_questions")
            .upsert({ ...question, id: value?.id ?? slug(question.prompt) })
            .select("id")
            .single(),
        );
        await actions.refresh();
      }}
      remove={
        value
          ? async () => {
              await checked(
                backend()
                  .from("knowledge_questions")
                  .delete()
                  .eq("id", value.id)
                  .select("id")
                  .single(),
              );
              await actions.refresh();
              cleared();
            }
          : undefined
      }
    >
      <label className="field">
        Question placement
        <select
          value={row.scope}
          onChange={(e) => {
            const scope = e.target.value as Question["scope"];
            patch({
              scope,
              step_index: scope === "step" ? 0 : null,
              lesson_id: scope === "lab" ? null : (data.lessons[0]?.id ?? null),
              lab_id: scope === "lab" ? (exercises[0]?.id ?? null) : null,
            });
          }}
        >
          <option value="step">Lesson step</option>
          <option value="final">Final quiz</option>
          <option value="lab">Code Lab exercise</option>
        </select>
      </label>
      {row.scope === "lab" ? (
        <label className="field">
          Exercise
          <select
            value={row.lab_id ?? ""}
            onChange={(e) => patch({ lab_id: e.target.value })}
          >
            <option value="">Choose exercise</option>
            {exercises.map((e) => (
              <option value={e.id} key={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label className="field">
          Lesson
          <select
            value={row.lesson_id ?? ""}
            onChange={(e) =>
              patch({
                lesson_id: e.target.value,
                step_index: row.scope === "step" ? 0 : null,
              })
            }
          >
            {data.lessons.map((lesson) => (
              <option value={lesson.id} key={lesson.id}>
                {lesson.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {row.scope === "step" && (
        <NumberField
          label="Step number"
          value={(row.step_index ?? 0) + 1}
          min={1}
          max={selectedLesson?.steps.length ?? 1}
          set={(number) => patch({ step_index: number - 1 })}
        />
      )}
      <NumberField
        label="Order in the quiz"
        value={row.position + 1}
        min={1}
        set={(number) => patch({ position: number - 1 })}
      />
      <label className="field">
        Question type
        <select
          value={row.question_type}
          onChange={(e) =>
            patch({ question_type: e.target.value as QuestionType })
          }
        >
          <option value="multiple">Multiple choice</option>
          <option value="boolean">True or false</option>
          <option value="code">Missing code</option>
          <option value="order">Order the steps</option>
          <option value="bug">Find the bug</option>
        </select>
      </label>
      <Text
        label="Topic"
        value={row.topic}
        set={(topic) => patch({ topic })}
        required
      />
      <Text
        label="Question"
        required
        multiline
        value={row.prompt}
        set={(prompt) => patch({ prompt })}
      />
      {row.question_type !== "code" && (
        <Text
          label="Choices, one per line"
          multiline
          required
          value={options}
          set={setOptions}
        />
      )}
      <Text
        label={
          row.question_type === "order"
            ? "Correct order, one choice per line"
            : "Correct answer"
        }
        multiline
        required
        value={answer}
        set={setAnswer}
      />
      <Text
        label="Explanation"
        multiline
        required
        value={row.explanation ?? ""}
        set={(explanation) => patch({ explanation })}
      />
      <Button type="button" onClick={() => setPreview(!preview)}>
        {preview ? "Close preview" : "Preview question"}
      </Button>
      {preview && (
        <div id="training-preview">
          <QuestionCard
            key={JSON.stringify(question)}
            question={{ ...question, id: "preview-question" }}
            review="#training-preview"
            submit={async (q, answer: Answer) => ({
              correct: evaluate(q, answer),
              explanation: q.explanation ?? "",
              xp: 0,
              gems: 0,
            })}
          />
        </div>
      )}
    </Editor>
  );
}
function LabEditor({
  value,
  cleared,
}: {
  value?: Exercise;
  cleared: () => void;
}) {
  const [row, set] = useState<Exercise>(
    value ?? {
      id: "",
      track: "unity",
      language: "csharp",
      title: "",
      instructions: "",
      position: 0,
      pro: false,
      starter: "",
      solution: "",
      tests: [],
      hints: [],
    },
  );
  const [tests, setTests] = useState(
    row.tests.map((rule) => rule.label + "|" + rule.token).join("\n"),
  );
  const [hints, setHints] = useState((row.hints ?? []).join("\n"));
  const actions = useAdminActions();
  const patch = (part: Partial<Exercise>) => set({ ...row, ...part });
  return (
    <Editor
      title={value ? "Edit exercise" : "New exercise"}
      save={async () => {
        const rules: Rule[] = tests
          .split(/\r?\n/)
          .filter(Boolean)
          .map((line) => {
            const [label, ...parts] = line.split("|");
            return { label: label.trim(), token: parts.join("|").trim() };
          });
        if (
          !rules.length ||
          rules.length > 16 ||
          rules.some((rule) => !rule.label || !rule.token)
        )
          throw new Error(
            "Enter check labels and expected tokens using a | separator.",
          );
        const docs = {
          ...row,
          id: value?.id ?? slug(row.title),
          tests: rules,
          hints: hints
            .split(/\r?\n/)
            .map((h) => h.trim())
            .filter(Boolean),
        };
        await checked(
          backend().from("lab_exercises").upsert(docs).select("id").single(),
        );
        await actions.refresh();
      }}
      remove={
        value
          ? async () => {
              await checked(
                backend()
                  .from("lab_exercises")
                  .delete()
                  .eq("id", value.id)
                  .select("id")
                  .single(),
              );
              await actions.refresh();
              cleared();
            }
          : undefined
      }
    >
      <Text
        label="Exercise title"
        value={row.title}
        set={(title) => patch({ title })}
        required
      />
      <Text
        label="Instructions"
        value={row.instructions}
        set={(instructions) => patch({ instructions })}
        multiline
        required
      />
      <label className="field">
        Track
        <select
          value={row.track}
          onChange={(e) => patch({ track: e.target.value as Track })}
        >
          {Object.entries(tracks).map(([key, name]) => (
            <option value={key} key={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Language
        <select
          value={row.language}
          onChange={(e) => patch({ language: e.target.value as Language })}
        >
          {Object.entries(languages).map(([key, name]) => (
            <option value={key} key={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <Toggle
        label="Creator Tier exercise"
        value={row.pro}
        set={(pro) => patch({ pro })}
      />
      <NumberField
        label="Track order"
        value={row.position + 1}
        min={1}
        set={(number) => patch({ position: number - 1 })}
      />
      <Text
        label="Starter code"
        multiline
        value={row.starter}
        set={(starter) => patch({ starter })}
        required
      />
      <Text
        label="Solution"
        multiline
        value={row.solution ?? ""}
        set={(solution) => patch({ solution })}
        required
      />
      <Text
        label="Checks, one label | token per line"
        multiline
        value={tests}
        set={setTests}
        required
      />
      <Text
        label="Hints, one per line"
        multiline
        value={hints}
        set={setHints}
      />
    </Editor>
  );
}
