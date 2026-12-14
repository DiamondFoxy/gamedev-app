import { useState } from "react";
import { CircleHelp } from "lucide-react";
import { Button, Status } from "../../components/ui";
import { useInstructionComplete } from "../learning/instruction-checklist";
import type { EngineGuide } from "../learning/model";
import type { GlossaryQuestion } from "../learning/model";
import { usePublicContent } from "../settings/public-content";
import bundledQuestions from "./collision-questions.json";

function isQuestion(value: unknown): value is GlossaryQuestion {
  if (!value || typeof value !== "object") return false;
  const question = value as Partial<GlossaryQuestion>;
  return (
    typeof question.prompt === "string" &&
    typeof question.explanation === "string" &&
    Array.isArray(question.options) &&
    question.options.length >= 2 &&
    question.options.every((option) => typeof option === "string") &&
    typeof question.correct === "number" &&
    Number.isInteger(question.correct) &&
    question.correct >= 0 &&
    question.correct < question.options.length
  );
}

export function CollisionQuestions({
  task,
  guides,
  completed,
  onResult,
}: {
  task: string;
  guides: EngineGuide[];
  completed: boolean;
  onResult: (correct: boolean) => void;
}) {
  const unlocked = useInstructionComplete(task, guides);
  const published = usePublicContent(
    (state) => state.pack?.chapters?.["2d-4"],
  ) as { questions?: unknown } | undefined;
  const questions =
    Array.isArray(published?.questions) &&
    published.questions.length === 3 &&
    published.questions.every(isQuestion)
      ? published.questions
      : bundledQuestions;
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [score, setScore] = useState<number>();
  return (
    <section className="stack">
      <h2
        className="instruction-heading"
        id="collision-task-questions"
        tabIndex={-1}
      >
        <CircleHelp size={17} aria-hidden /> ④ QUESTIONS
      </h2>
      {!unlocked && !completed && <Status>Finish the steps first.</Status>}
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (
            !unlocked ||
            completed ||
            Object.keys(answers).length !== questions.length
          )
            return;
          const correct = questions.filter(
            (question, index) => question.correct === answers[index],
          ).length;
          setScore(correct);
          onResult(correct >= 2);
        }}
      >
        {questions.map((question, index) => (
          <fieldset
            className="stack"
            key={question.prompt}
            disabled={!unlocked || completed}
          >
            <legend>{question.prompt}</legend>
            {question.options.map((option, choice) => (
              <label className="bar" key={option}>
                <input
                  type="radio"
                  name={`collisions-${index}`}
                  checked={answers[index] === choice}
                  onChange={() => {
                    setAnswers({ ...answers, [index]: choice });
                    setScore(undefined);
                  }}
                />
                {option}
              </label>
            ))}
            {score !== undefined && (
              <p>
                {answers[index] === question.correct
                  ? "Correct. "
                  : "Review the steps. "}
                {question.explanation}
              </p>
            )}
          </fieldset>
        ))}
        {score !== undefined && <Status>{score} of 3 correct</Status>}
        <Button
          type="submit"
          disabled={
            !unlocked ||
            completed ||
            Object.keys(answers).length !== questions.length
          }
        >
          Check answers
        </Button>
      </form>
    </section>
  );
}
