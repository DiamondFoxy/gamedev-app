import { useState } from "react";
import { CircleHelp } from "lucide-react";
import { Button, Status } from "../../components/ui";
import { useSession } from "../account/session";
import { awardGlossary, useRewardWallet } from "../rewards/service";
import type { GlossaryQuestion } from "./model";
import data from "./glossary-questions.json";

const bundledQuestions: Partial<Record<string, GlossaryQuestion[]>> = data;
export const glossaryQuestions = (id: string) => bundledQuestions[id];

export function GlossaryQuestions({
  id,
  questions,
}: {
  id: string;
  questions: GlossaryQuestion[];
}) {
  const owner = useSession((state) => state.user?.id);
  return <Questions key={owner ?? "guest"} id={id} questions={questions} />;
}

function Questions({
  id,
  questions,
}: {
  id: string;
  questions: GlossaryQuestion[];
}) {
  const learned = useRewardWallet().claims.includes("glossary:" + id);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  if (questions.length !== 2) return null;
  return (
    <section className="stack">
      <h3 className="instruction-heading">
        <CircleHelp size={17} aria-hidden /> ④ QUESTIONS
      </h3>
      {learned ? (
        <Status>Learned ✓</Status>
      ) : (
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (
              questions.every(
                (question, index) => answers[index] === question.correct,
              )
            )
              awardGlossary(id);
          }}
        >
          {questions.map((question, index) => (
            <fieldset className="stack" key={question.prompt}>
              <legend>{question.prompt}</legend>
              {question.options.map((option, choice) => (
                <label className="bar" key={option}>
                  <input
                    type="radio"
                    name={`glossary-${id}-${index}`}
                    checked={answers[index] === choice}
                    onChange={() => {
                      setAnswers({ ...answers, [index]: choice });
                      setSubmitted(false);
                    }}
                  />
                  {option}
                </label>
              ))}
              {submitted && (
                <p>
                  {answers[index] === question.correct
                    ? "Correct. "
                    : "Try again. "}
                  {question.explanation}
                </p>
              )}
            </fieldset>
          ))}
          <Button
            type="submit"
            disabled={Object.keys(answers).length !== questions.length}
          >
            Check answers
          </Button>
        </form>
      )}
    </section>
  );
}
