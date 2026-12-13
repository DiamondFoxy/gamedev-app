import { InlineText } from "../admin/inline";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button, Card, Heading, Progress, Status } from "../../components/ui";
import { useCatalog } from "../learning/catalog";
import {
  scores,
  type Answer,
  type Feedback,
  type ProgressByQuestion,
  type Question,
} from "./model";
import { useKnowledgeReview } from "./service";

export function QuestionCard({
  question,
  stats,
  submit,
  onAnswer,
  review,
}: {
  question: Question;
  stats?: ProgressByQuestion[string];
  submit: (question: Question, answer: Answer) => Promise<Feedback>;
  onAnswer?: (correct: boolean) => void;
  review: string;
}) {
  const [value, setValue] = useState("");
  const [order, setOrder] = useState(question.options);
  const [feedback, setFeedback] = useState<Feedback>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ordering = question.question_type === "order";
  const done = Boolean(stats?.correct || feedback?.correct);
  async function answer() {
    setBusy(true);
    setError("");
    try {
      const result = await submit(question, ordering ? order : value);
      setFeedback(result);
      onAnswer?.(result.correct);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not check your answer.",
      );
    } finally {
      setBusy(false);
    }
  }
  function move(from: number, to: number) {
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    setOrder(next);
  }
  return (
    <Card className="knowledge-card">
      <div className="stack">
        <fieldset disabled={busy || done}>
          <legend>
            <InlineText
              target={{
                scope: "knowledge_questions",
                item: question.id,
                field: "prompt",
              }}
              value={question.prompt}
            />
          </legend>
          {ordering ? (
            <ol className="stack">
              {order.map((part, index) => (
                <li className="row" key={part}>
                  <span>
                    {index + 1}. {part}
                  </span>
                  <span className="bar">
                    <Button
                      type="button"
                      disabled={index === 0}
                      aria-label={"Move " + part + " up"}
                      onClick={() => move(index, index - 1)}
                    >
                      <ArrowUp size={15} />
                    </Button>
                    <Button
                      type="button"
                      disabled={index === order.length - 1}
                      aria-label={"Move " + part + " down"}
                      onClick={() => move(index, index + 1)}
                    >
                      <ArrowDown size={15} />
                    </Button>
                  </span>
                </li>
              ))}
            </ol>
          ) : question.question_type === "code" ? (
            <label className="field">
              Missing code
              <input
                autoComplete="off"
                spellCheck={false}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
          ) : (
            question.options.map((option) => (
              <label className="list-item bar" key={option}>
                <input
                  type="radio"
                  name={question.id}
                  checked={value === option}
                  onChange={() => setValue(option)}
                />
                {option}
              </label>
            ))
          )}
        </fieldset>
        <Button
          type="button"
          onClick={() => void answer()}
          disabled={busy || done || (!ordering && !value)}
        >
          {done
            ? "Passed"
            : busy
              ? "Checking answer…"
              : feedback
                ? "Retry answer"
                : "Check answer"}
        </Button>
      </div>
      {feedback && (
        <Status error={!feedback.correct && !feedback.queued}>
          {feedback.queued
            ? "Answer queued for sync."
            : feedback.correct
              ? "Correct."
              : "Incorrect."}{" "}
          {feedback.explanation}
          {(feedback.gems > 0 || feedback.xp > 0) && (
            <>
              {" "}
              +{feedback.xp} XP
              {feedback.gems ? +", +" + feedback.gems + " gems" : ""}.
            </>
          )}
          <div>
            <a
              className="text-link"
              href={review}
              onClick={(event) => {
                event.preventDefault();
                document
                  .querySelector(review)
                  ?.scrollIntoView({ block: "start" });
              }}
            >
              Review this step
            </a>
          </div>
        </Status>
      )}
      {error && <Status error>{error}</Status>}
    </Card>
  );
}
export function Mistakes() {
  const review = useKnowledgeReview();
  const { data } = useCatalog();
  const rows = review.rows.map((row) => ({
    ...row,
    path:
      row.path ??
      data?.paths.find((path) =>
        path.lessons.some((lesson) => lesson.id === row.lesson_id),
      )?.title ??
      null,
  }));
  const mistakes = rows.filter((row) => !row.first_try_correct);
  return (
    <>
      <Heading
        title="Review mistakes"
        subtitle="See where you need more practice and revisit the original lesson."
      />
      {review.error && <Status error>{review.error.message}</Status>}
      {review.loading ? (
        <div className="skeleton" aria-label="Loading your results" />
      ) : rows.length === 0 ? (
        <Status>Answer a knowledge check to see your accuracy here.</Status>
      ) : (
        <>
          <div className="split">
            <Card>
              <h2>First-try accuracy by path</h2>
              {scores(rows, "path").map((group) => (
                <div className="list-item" key={group.label}>
                  <p>
                    {group.label} · {group.percent}%
                  </p>
                  <Progress
                    value={group.percent}
                    label={group.label + " accuracy"}
                  />
                </div>
              ))}
            </Card>
            <Card>
              <h2>Topics to practise</h2>
              {scores(rows, "topic").map((group) => (
                <div className="list-item" key={group.label}>
                  <p>
                    {group.label} · {group.correct}/{group.total}
                  </p>
                  <Progress
                    value={group.percent}
                    label={group.label + " accuracy"}
                  />
                </div>
              ))}
            </Card>
          </div>
          <Card className="dashboard-stats">
            <h2>Questions to revisit</h2>
            {mistakes.length ? (
              mistakes.map((row) => (
                <div className="list-item row" key={row.question_id}>
                  <div>
                    <h3>{row.prompt}</h3>
                    <p>
                      {row.attempts} attempts ·{" "}
                      {row.correct ? "Passed on retry" : "Practice needed"}
                    </p>
                  </div>
                  <Link
                    className="button"
                    to={
                      row.lesson_id
                        ? "/lesson/" + row.lesson_id
                        : "/code-lab?exercise=" +
                          encodeURIComponent(row.lab_id ?? "")
                    }
                  >
                    Review
                  </Link>
                </div>
              ))
            ) : (
              <p>No missed questions yet.</p>
            )}
          </Card>
        </>
      )}
    </>
  );
}
