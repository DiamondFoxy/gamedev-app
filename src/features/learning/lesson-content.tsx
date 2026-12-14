import { InstructionLines } from "../create/instructions";
import { InlineText, useDraftValue } from "../admin/inline";
import { EditorPhoto } from "../admin/editor-fields";
import {
  colliderBrief,
  colliderGuide,
  EngineInstructions,
  TaskBrief,
} from "./engine-instructions";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SignInLink } from "../account/signin";
import { Link } from "react-router-dom";
import { Check, Copy } from "lucide-react";
import hljs from "highlight.js/lib/core";
import csharp from "highlight.js/lib/languages/csharp";
import "highlight.js/styles/github-dark.css";
import {
  Badge,
  Button,
  Card,
  Heading,
  Locked,
  Progress,
  Status,
} from "../../components/ui";
import { LessonText } from "../../components/lesson-text";
import { useSession } from "../account/session";
import { QuestionCard } from "../knowledge/screen";
import { passesFinal } from "../knowledge/model";
import { useKnowledge } from "../knowledge/service";
import { saveOffline } from "../pro/offline";
import { useCatalog, useLesson } from "./catalog";
import { activityKey, useProgress } from "./progress";
import { canRead, type Role, type Term } from "./model";
hljs.registerLanguage("csharp", csharp);

export function LessonContent({
  id,
  role,
  renderGlossary,
  initialStep,
}: {
  id: string;
  initialStep?: number;
  role: Role;
  renderGlossary: (text: string, terms: Term[]) => ReactNode;
}) {
  const session = useSession((s) => s.user);
  const [selectedStep, setStep] = useState<{ lesson: string; step: number }>();
  const [choice, setChoice] = useState<number>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, isError } = useCatalog();
  const path = data?.paths.find((p) =>
    p.lessons.some((lesson) => lesson.id === id),
  );
  const summary = path?.lessons.find((lesson) => lesson.id === id);
  const allowed = Boolean(
    path && summary && canRead(role, path.pro || summary.pro),
  );
  const lesson = useLesson(allowed ? id : "");
  const { activities, resume, record, position, ready } = useProgress();
  const lastOpened = useRef<string>();
  const assessments = useKnowledge(allowed ? id : undefined);
  const step = Math.max(
    0,
    Math.min(
      (lesson.data?.steps.length ?? 1) - 1,
      selectedStep?.lesson === id
        ? selectedStep.step
        : (initialStep ?? (position?.lesson === id ? position.step : 0)),
    ),
  );
  const stepText = useDraftValue(
    { scope: "lessons", item: id, field: "steps/" + step + "/text" },
    lesson.data?.steps[step]?.text ?? "",
  );
  const lessonTitle = useDraftValue(
    { scope: "lessons", item: id, field: "title" },
    lesson.data?.title ?? "",
  );
  useEffect(() => {
    if (!ready || !allowed || !lesson.data || lastOpened.current === id) return;
    lastOpened.current = id;
    if (initialStep !== undefined || position?.lesson !== id) resume(id, step);
  }, [id, initialStep, step, resume, allowed, lesson.data, position, ready]);
  if (isError) return <Status error>Could not load lesson information.</Status>;
  if (!data || (allowed && lesson.isPending))
    return <div className="skeleton" aria-label="Loading lesson" />;
  if (!path || !summary) return <Heading title="Lesson not found" />;
  if (!allowed)
    return (
      <>
        <Heading
          title="Creator Tier lesson"
          subtitle="Sign in with Creator Tier access to open this lesson."
        />
        {role === "guest" && (
          <SignInLink className="button">
            Sign in to open this lesson
          </SignInLink>
        )}
        <Link className="button primary" to="/pro">
          <Locked />
        </Link>
      </>
    );
  if (!lesson.data)
    return (
      <Status error>
        Lesson content is unavailable. Reconnect and try again.
      </Status>
    );
  const content = lesson.data;
  const current = content.steps[step];
  const brief =
    current.brief ??
    (id === "unity-2d-starter-path-1" && step === 0
      ? colliderBrief.tutorial
      : undefined);
  const engineGuides =
    current.engines ??
    (id === "unity-2d-starter-path-1" && step === 0
      ? colliderGuide("collider")
      : undefined);
  function selectStep(index: number) {
    setStep({ lesson: id, step: index });
    resume(id, index);
  }
  const stepChecks = (i: number) =>
    assessments.questions.filter(
      (q) => q.scope === "step" && q.step_index === i,
    );
  const isStepPassed = (i: number) =>
    Boolean(activities[activityKey({ lesson: id, kind: "step", index: i })]) ||
    (stepChecks(i).length > 0 &&
      stepChecks(i).every((q) => assessments.stats[q.id]?.correct));
  const allSteps = content.steps.every((_, i) => isStepPassed(i));
  const finals = assessments.questions.filter((q) => q.scope === "final");
  const answered = finals.filter(
    (q) => assessments.stats[q.id]?.correct,
  ).length;
  const structured = assessments.questions.length > 0;
  const quiz = activities[activityKey({ lesson: id, kind: "quiz", index: 0 })];
  const completed =
    Boolean(
      activities[activityKey({ lesson: id, kind: "complete", index: 0 })],
    ) ||
    (allSteps && passesFinal(finals.length, answered));
  const previous = path.lessons[path.lessons.findIndex((l) => l.id === id) - 1];
  const next = path.lessons[path.lessons.findIndex((l) => l.id === id) + 1];
  async function legacy(kind: "step" | "quiz" | "complete", index: number) {
    setBusy(true);
    setStatus("");
    try {
      if (
        kind === "quiz" &&
        typeof content.quiz.answer === "number" &&
        choice !== content.quiz.answer
      ) {
        setStatus("Try again. Compare the outcome with what you expected.");
        return;
      }
      await record({
        lesson: id,
        kind,
        index,
        choice: kind === "quiz" ? choice : undefined,
      });
      setStatus(
        kind === "complete"
          ? "Lesson completed."
          : kind === "step"
            ? "Step completed."
            : "Quiz passed.",
      );
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Could not save progress.",
      );
    } finally {
      setBusy(false);
    }
  }
  function credit(
    idOfQuestion: string,
    correct: boolean,
    phase: "step" | "final",
  ) {
    if (!correct) return;
    const collection = phase === "step" ? stepChecks(step) : finals;
    const count = collection.filter(
      (q) => idOfQuestion === q.id || assessments.stats[q.id]?.correct,
    ).length;
    if (phase === "step" && collection.length === count)
      void record({ lesson: id, kind: "step", index: step });
    if (phase === "final" && passesFinal(collection.length, count)) {
      void record({
        lesson: id,
        kind: "quiz",
        index: 0,
        choice: content.quiz.answer,
      }).then(() => record({ lesson: id, kind: "complete", index: 0 }));
    }
  }
  return (
    <>
      <Link to={"/paths/" + path.id} className="muted small">
        ← {path.title}
      </Link>
      <Heading title={lessonTitle} subtitle={content.duration + " min"}>
        <div className="bar">
          <Badge pro={path.pro || content.pro} />
          <InlineText
            target={{ scope: "lessons", item: id, field: "title" }}
            value={content.title}
            buttonOnly
          />
          <Link to="/review" className="button">
            Review mistakes
          </Link>
          {session && (
            <Button
              onClick={() => {
                try {
                  saveOffline(session.id, content);
                  setStatus("Lesson text saved for offline use.");
                } catch {
                  setStatus("Could not save the lesson on this device.");
                }
              }}
            >
              Save offline
            </Button>
          )}
        </div>
      </Heading>
      <div className="lesson-grid">
        <Card>
          <h2>Steps</h2>
          <div className="stack">
            {content.steps.map((item, i) => (
              <Button
                key={i}
                aria-pressed={i === step}
                disabled={
                  i > 0 &&
                  !content.steps.slice(0, i).every((_, n) => isStepPassed(n))
                }
                variant={i === step ? "primary" : "secondary"}
                onClick={() => selectStep(i)}
              >
                {isStepPassed(i) && <Check size={16} />} {item.title}
              </Button>
            ))}
          </div>
        </Card>
        <div className="stack">
          {current && (
            <Card className="lesson-step">
              <InstructionLines
                instruction={{
                  what:
                    "Follow the directions for “" +
                    current.title +
                    "”, then complete the step.",
                  where:
                    "Tutorials → this lesson → " +
                    current.title +
                    ". Follow the step directions below.",
                  target: "lesson-step",
                }}
              />
              <div
                id="lesson-step"
                data-guide-target="lesson-step"
                tabIndex={-1}
              >
                <h2>
                  <InlineText
                    value={current.title}
                    target={{
                      scope: "lessons",
                      item: id,
                      field: "steps/" + step + "/title",
                    }}
                  />
                </h2>
                <p className="lesson-text">
                  <LessonText
                    text={stepText}
                    part={(text) => renderGlossary(text, data.glossary)}
                  />
                </p>
                <InlineText
                  value={current.text}
                  buttonOnly
                  target={{
                    scope: "lessons",
                    item: id,
                    field: "steps/" + step + "/text",
                  }}
                />
                <EditorPhoto
                  target={{
                    scope: "lessons",
                    item: id,
                    field: "steps/" + step + "/image",
                  }}
                  name="lesson_image"
                  size="960×540"
                  src={current.image}
                />
                {brief && <TaskBrief brief={brief} />}
                {engineGuides && (
                  <EngineInstructions
                    guides={engineGuides}
                    task={`lesson:${id}:${step}`}
                    target={{
                      scope: "lessons",
                      item: id,
                      field: "steps/" + step + "/engines",
                    }}
                  />
                )}
                {current.code && (
                  <>
                    <div className="row actions">
                      <span>{current.language}</span>
                      <Button
                        onClick={() =>
                          void navigator.clipboard.writeText(current.code).then(
                            () => setStatus("Code copied."),
                            () => setStatus("Clipboard unavailable."),
                          )
                        }
                      >
                        <Copy size={14} /> Copy code
                      </Button>
                    </div>
                    <pre>
                      <code
                        className="hljs"
                        dangerouslySetInnerHTML={{
                          __html: hljs.highlight(current.code, {
                            language: hljs.getLanguage(current.language)
                              ? current.language
                              : "plaintext",
                          }).value,
                        }}
                      />
                    </pre>
                  </>
                )}
                {content.video && <video controls src={content.video} />}
              </div>
              {assessments.loading ? (
                <p role="status">Loading knowledge checks…</p>
              ) : assessments.error ? (
                <Status error>
                  Could not load the knowledge checks. Reconnect and try again.
                </Status>
              ) : stepChecks(step).length > 0 ? (
                <div className="lesson-question-group">
                  <h3>Step knowledge check</h3>
                  {stepChecks(step).map((question) => (
                    <QuestionCard
                      key={question.id}
                      question={question}
                      stats={assessments.stats[question.id]}
                      submit={assessments.submit}
                      review="#lesson-step"
                      onAnswer={(correct) =>
                        credit(question.id, correct, "step")
                      }
                    />
                  ))}
                </div>
              ) : (
                <Button
                  disabled={busy || isStepPassed(step)}
                  onClick={() => void legacy("step", step)}
                >
                  Mark step complete
                </Button>
              )}
              {step + 1 < content.steps.length && (
                <div className="actions">
                  <Button
                    disabled={!isStepPassed(step)}
                    onClick={() => selectStep(step + 1)}
                  >
                    Next step
                  </Button>
                </div>
              )}
            </Card>
          )}
          {structured ? (
            <Card>
              <h2>Final quiz</h2>
              {!allSteps ? (
                <p>
                  Pass the knowledge checks in each step to unlock this quiz.
                </p>
              ) : finals.length > 0 ? (
                <div className="lesson-question-group">
                  <p>
                    {answered} of {finals.length} correct · Pass with 70% or
                    higher.
                  </p>
                  <Progress
                    value={(100 * answered) / finals.length}
                    label="Final quiz score"
                  />
                  {finals.map((question) => (
                    <QuestionCard
                      key={question.id}
                      question={question}
                      stats={assessments.stats[question.id]}
                      submit={assessments.submit}
                      review="#lesson-step"
                      onAnswer={(correct) =>
                        credit(question.id, correct, "final")
                      }
                    />
                  ))}
                </div>
              ) : (
                <p>This lesson has no final questions yet.</p>
              )}
            </Card>
          ) : (
            !assessments.loading &&
            !assessments.error && (
              <Card>
                <h2>Knowledge check</h2>
                <fieldset>
                  <legend>{content.quiz.question}</legend>
                  {content.quiz.choices.map((c, i) => (
                    <label className="list-item bar" key={i}>
                      <input
                        type="radio"
                        name="quiz"
                        disabled={Boolean(quiz) || !allSteps}
                        checked={(quiz?.choice ?? choice) === i}
                        onChange={() => setChoice(i)}
                      />
                      {c}
                    </label>
                  ))}
                </fieldset>
                <Button
                  disabled={
                    busy || !allSteps || choice === undefined || Boolean(quiz)
                  }
                  onClick={() => void legacy("quiz", 0)}
                >
                  {quiz ? "Quiz passed" : "Check answer"}
                </Button>
              </Card>
            )
          )}
        </div>
      </div>
      {status && <Status>{status}</Status>}
      <div className="actions">
        {previous && (
          <Link className="button" to={"/lesson/" + previous.id}>
            Previous
          </Link>
        )}
        {completed ? (
          <span className="button" role="status">
            <Check size={15} /> Lesson completed
          </span>
        ) : (
          !structured && (
            <Button
              variant="primary"
              disabled={busy || !allSteps || !quiz}
              onClick={() => void legacy("complete", 0)}
            >
              Mark Complete
            </Button>
          )
        )}
        {next && (
          <Link className="button" to={"/lesson/" + next.id}>
            Next lesson
          </Link>
        )}
        <Link
          className="button"
          to={
            "/help/bug?task=" +
            encodeURIComponent(`${lessonTitle}, step ${step + 1}`)
          }
        >
          Report a mistake in this task
        </Link>
      </div>
    </>
  );
}
