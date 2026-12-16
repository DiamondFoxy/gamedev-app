import { useEffect, useMemo, useState, type ReactNode } from "react";
import { rememberBridgeItem } from "../engine/bridge";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CircleHelp,
  Copy,
  Flag,
  ListOrdered,
  Lock,
  MapPin,
  Target,
  TriangleAlert,
} from "lucide-react";
import hljs from "highlight.js/lib/core";
import csharp from "highlight.js/lib/languages/csharp";
import cpp from "highlight.js/lib/languages/cpp";
import python from "highlight.js/lib/languages/python";
import { Button, Progress, Slot } from "../../components/ui";
import { EditorPhoto } from "../admin/editor-fields";
import { useInlineEditor } from "../admin/inline";
import { fallbackToWeb, localPicture } from "../../lib/picture";
import {
  engineIds,
  engineNames,
  passed as passes,
  requiredCorrect,
  shuffled,
  type EngineId,
  type Question,
  type Snippet,
  type StructuredItem,
} from "./structured";
import {
  indexEntry,
  itemRoute,
  markDone,
  recordAttempt,
  setPreferredEngine,
  toggleStep,
  useItemResult,
  usePreferredEngine,
} from "./structured-content";
import "./task-page.css";
hljs.registerLanguage("csharp", csharp);
hljs.registerLanguage("cpp", cpp);
hljs.registerLanguage("python", python);

const languageNames: Record<Snippet["lang"], string> = {
  csharp: "C#",
  cpp: "C++",
  blueprint: "Blueprint nodes",
  gdscript: "GDScript",
  nodes: "Visual Editor nodes",
  text: "Text",
};
const highlightAs: Partial<Record<Snippet["lang"], string>> = {
  csharp: "csharp",
  cpp: "cpp",
  gdscript: "python",
};

export function CodeSnippet({ snippet }: { snippet: Snippet }) {
  const [copied, setCopied] = useState("");
  const language = highlightAs[snippet.lang];
  return (
    <div className="task-code">
      <div className="task-code-bar">
        <span>{languageNames[snippet.lang] ?? snippet.lang}</span>
        <Button
          variant="quiet"
          onClick={() =>
            void navigator.clipboard.writeText(snippet.text).then(
              () => setCopied("Copied"),
              () => setCopied("Clipboard unavailable"),
            )
          }
        >
          <Copy size={14} aria-hidden /> {copied || "Copy"}
        </Button>
      </div>
      <pre>
        {language ? (
          <code
            className="hljs"
            dangerouslySetInnerHTML={{
              __html: hljs.highlight(snippet.text, { language }).value,
            }}
          />
        ) : (
          <code>{snippet.text}</code>
        )}
      </pre>
    </div>
  );
}

/** Lime outlines and labels drawn over a real engine screenshot. */
function Highlights({ boxes }: { boxes?: { label: string; box: number[] }[] }) {
  return (
    <>
      {boxes?.map(({ label, box: [x, y, w, h] }) => (
        <span
          key={label + x + y}
          className={"task-shot-box" + (y < 6 ? " is-top" : "")}
          style={{
            left: x + "%",
            top: y + "%",
            width: w + "%",
            height: h + "%",
          }}
          aria-hidden
        >
          <span className="task-shot-label">{label}</span>
        </span>
      ))}
    </>
  );
}

/** Numbered lines that match the numbered highlights drawn on a step photo. */
function PhotoCaption({ lines }: { lines?: string[] }) {
  if (!lines?.length) return null;
  return (
    <figcaption>
      <ol className="task-photo-notes">
        {lines.map((line, n) => (
          <li key={n}>
            <span className="task-photo-badge" aria-hidden>
              {n + 1}
            </span>
            <span>{line}</span>
          </li>
        ))}
      </ol>
    </figcaption>
  );
}

/** Location chips: "Inspector ▸ Add Component" or a list of trails joined by "then". */
export function Breadcrumbs({ trails }: { trails: string[][] }) {
  return (
    <div className="task-trails">
      {trails.map((trail, index) => (
        <div className="task-trail-row" key={index}>
          {index > 0 && <span className="task-then">then</span>}
          <ol className="task-crumbs" aria-label="Location">
            {trail.map((part, step) => (
              <li key={step}>
                {step > 0 && (
                  <span className="task-crumb-sep" aria-hidden>
                    ▸
                  </span>
                )}
                <span className="task-chip">{part}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
const chipsOf = (where: string) => where.split(/\s*▸\s*/).filter(Boolean);

export function EngineTabs({
  engine,
  item,
  label = "Engine",
  vertical = false,
}: {
  engine: EngineId;
  item?: StructuredItem;
  label?: string;
  vertical?: boolean;
}) {
  return (
    <div
      className={vertical ? "task-engines is-vertical" : "task-engines"}
      role="group"
      aria-label={label}
    >
      {engineIds.map((id) => (
        <button
          type="button"
          key={id}
          className="task-pill"
          aria-pressed={engine === id}
          onClick={() => setPreferredEngine(id)}
        >
          {engineNames[id]}
          {item && !item.where[id]?.available && (
            <span className="task-pill-note"> · alternative</span>
          )}
        </button>
      ))}
    </div>
  );
}

function focusSection(id: string) {
  const heading = document.getElementById(id);
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start", behavior: "smooth" });
}

type Answer = number | number[] | undefined;
function initialAnswer(question: Question, seed: string): Answer {
  return question.type === "order"
    ? shuffled(
        question.options.map((_, index) => index),
        seed,
      )
    : undefined;
}
const isCorrect = (question: Question, answer: Answer) =>
  question.type === "order"
    ? Array.isArray(answer) && answer.every((value, index) => value === index)
    : answer === question.correct;

function QuestionCard({
  question,
  index,
  name,
  answer,
  setAnswer,
  graded,
  disabled,
  onReview,
}: {
  question: Question;
  index: number;
  name: string;
  answer: Answer;
  setAnswer: (answer: Answer) => void;
  graded: boolean;
  disabled: boolean;
  onReview: () => void;
}) {
  const right = graded && isCorrect(question, answer);
  const typeLabel = {
    choice: "Multiple choice",
    truefalse: "True or false",
    location: "Where is it?",
    order: "Put in order",
    spot: "Spot the mistake",
  }[question.type];
  return (
    <div
      className={
        "task-question" + (graded ? (right ? " is-right" : " is-wrong") : "")
      }
    >
      <fieldset disabled={disabled}>
        <legend>
          <span className="task-question-type">
            {index + 1}. {typeLabel}
          </span>
          <span className="task-question-prompt">{question.prompt}</span>
        </legend>
        {question.code && (
          <pre className="task-question-code">
            <code>{question.code}</code>
          </pre>
        )}
        {question.type === "order" && Array.isArray(answer) ? (
          <ol className="task-order">
            {answer.map((option, position) => (
              <li key={option}>
                <span>{question.options[option]}</span>
                <span className="task-order-moves">
                  <Button
                    variant="quiet"
                    aria-label={"Move up: " + question.options[option]}
                    disabled={position === 0}
                    onClick={() => {
                      const next = [...answer];
                      [next[position - 1], next[position]] = [
                        next[position],
                        next[position - 1],
                      ];
                      setAnswer(next);
                    }}
                  >
                    <ArrowUp size={14} aria-hidden />
                  </Button>
                  <Button
                    variant="quiet"
                    aria-label={"Move down: " + question.options[option]}
                    disabled={position === answer.length - 1}
                    onClick={() => {
                      const next = [...answer];
                      [next[position + 1], next[position]] = [
                        next[position],
                        next[position + 1],
                      ];
                      setAnswer(next);
                    }}
                  >
                    <ArrowDown size={14} aria-hidden />
                  </Button>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <div className="task-options">
            {question.options.map((option, choice) => (
              <label
                key={choice}
                className={
                  "task-option" +
                  (graded && choice === question.correct ? " is-answer" : "")
                }
              >
                <input
                  type="radio"
                  name={name}
                  checked={answer === choice}
                  onChange={() => setAnswer(choice)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
      {graded && (
        <div className="task-feedback" role="status">
          <strong>{right ? "✓ Correct." : "✗ Not quite."}</strong>{" "}
          {question.explanation}{" "}
          {!right && (
            <button type="button" className="task-link" onClick={onReview}>
              {question.review > 0
                ? "Review step " + question.review
                : "Review where to find it"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export interface PassResult {
  firstTry: boolean;
  correct: number;
  total: number;
}

/**
 * The shared page for a Tutorial task, Chapter step or Glossary term:
 * ① what · ② where · ③ how · ④ questions, with a sticky section menu.
 */
export function TaskPage({
  item,
  heading,
  aside,
  next,
  reportTask,
  onPass,
  onFail,
  footer,
  engineMenu = false,
}: {
  item: StructuredItem;
  heading?: ReactNode;
  aside?: ReactNode;
  next?: { to: string; label: string };
  reportTask: string;
  /** Awards the reward and returns the message shown under the result. */
  onPass?: (result: PassResult) => string | void;
  onFail?: () => void;
  footer?: ReactNode;
  /** Choose the engine from the left menu instead of the tabs in ②. */
  engineMenu?: boolean;
}) {
  const glossary = item.kind === "glossary";
  const engine = usePreferredEngine();
  useEffect(() => {
    rememberBridgeItem(item.id);
  }, [item.id]);
  const result = useItemResult(item.id);
  const editor = useInlineEditor();
  const editing = Boolean(editor && !editor.preview);
  const where = item.where[engine];
  const how = item.how[engine];
  const steps = how?.steps ?? [];
  const checked = (result.checked[engine] ?? []).filter(
    (n) => n < steps.length,
  );
  const stepsDone = steps.length > 0 && checked.length === steps.length;
  const unlocked = stepsDone || result.done || result.passed;
  const seed = item.id + ":" + engine;
  const [answers, setAnswers] = useState<Answer[]>(() =>
    item.questions.map((question, index) =>
      initialAnswer(question, item.id + ":" + index),
    ),
  );
  const [graded, setGraded] = useState(false);
  const [message, setMessage] = useState("");
  const correct = item.questions.filter((question, index) =>
    isCorrect(question, answers[index]),
  ).length;
  const total = item.questions.length;
  const ready = answers.every((answer) => answer !== undefined);
  const anchor = (part: string) => item.id + "-" + part;
  const photo = (field: string) => ({
    scope: "learning",
    item: item.id,
    field,
  });
  const sections = [
    ["what", glossary ? "What it is" : "What to do", Target],
    ["where", "Where to find it", MapPin],
    ["how", glossary ? "How to use it" : "How to do it", ListOrdered],
    ["questions", "Questions", CircleHelp],
  ] as const;
  const progress =
    (checked.length + (result.passed ? total : 0)) /
    Math.max(1, steps.length + total);
  const links = useMemo(
    () =>
      item.links
        .map((id) => ({ id, entry: indexEntry(id) }))
        .filter((link) => link.entry),
    [item.links],
  );

  function grade() {
    const pass = passes(correct, total);
    const firstTry = recordAttempt(item.id, correct, total, pass);
    setGraded(true);
    if (pass) {
      const note = result.passed
        ? "You already earned this reward."
        : onPass?.({ firstTry, correct, total });
      setMessage(
        "Passed! " +
          (firstTry && !result.passed ? "First-try bonus applied. " : "") +
          (note || ""),
      );
    } else {
      onFail?.();
      setMessage(
        "You need " +
          requiredCorrect(total) +
          " of " +
          total +
          " to pass. Review the steps and try again.",
      );
    }
  }
  function retry() {
    setGraded(false);
    setMessage("");
    setAnswers(
      item.questions.map((question, index) =>
        initialAnswer(question, item.id + ":" + index + ":" + result.attempts),
      ),
    );
  }

  return (
    <div className="task-layout">
      <nav className="task-menu card" aria-label="Task sections">
        {engineMenu && (
          <div className="task-engine-menu">
            <small className="task-engine-menu-title">Engine</small>
            <EngineTabs engine={engine} item={item} vertical />
          </div>
        )}
        <div className="task-menu-progress">
          <small>
            {result.passed
              ? "Complete ✓"
              : Math.round(progress * 100) + "% complete"}
          </small>
          <Progress value={progress * 100} label="Task progress" />
        </div>
        <ol className="task-menu-list">
          {sections.map(([key, label, Icon], index) => {
            const state =
              key === "how"
                ? checked.length + "/" + steps.length
                : key === "questions"
                  ? result.passed
                    ? "✓"
                    : unlocked
                      ? "Ready"
                      : "Locked"
                  : "";
            return (
              <li key={key}>
                <button
                  type="button"
                  className="task-menu-item"
                  onClick={() => focusSection(anchor(key))}
                >
                  <span className="task-menu-num" aria-hidden>
                    {"①②③④"[index]}
                  </span>
                  <Icon size={15} aria-hidden />
                  <span className="task-menu-label">{label}</span>
                  {state && <small className="task-menu-state">{state}</small>}
                </button>
              </li>
            );
          })}
        </ol>
        {aside}
      </nav>
      <div className="task-body">
        {heading}

        <section className="card task-section" aria-labelledby={anchor("what")}>
          <h2 className="task-section-title" id={anchor("what")} tabIndex={-1}>
            <span className="task-num" aria-hidden>
              ①
            </span>
            <Target size={18} aria-hidden />
            {glossary ? "WHAT IT IS" : "WHAT TO DO"}
          </h2>
          <p className="task-goal">{item.what.goal}</p>
          <div className="task-what-grid">
            <div className="stack">
              <div>
                <h3>Why it matters</h3>
                <p>{item.what.why}</p>
              </div>
              {!glossary && (
                <div>
                  <h3>End result</h3>
                  <p>{item.what.result}</p>
                </div>
              )}
            </div>
            <EditorPhoto
              target={photo("what/image")}
              name={glossary ? "term_picture" : "end_result"}
              size="1000×560"
              src={item.what.image}
            />
          </div>
          {!glossary && (
            <dl className="task-info">
              <div>
                <dt>Difficulty</dt>
                <dd>{item.what.difficulty}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{item.what.minutes} min</dd>
              </div>
              <div>
                <dt>Reward</dt>
                <dd>
                  +{item.what.reward.xp} XP · +{item.what.reward.gems} gems
                </dd>
              </div>
              <div>
                <dt>Engines</dt>
                <dd>
                  {engineIds
                    .filter((id) => item.where[id]?.available)
                    .map((id) => engineNames[id])
                    .join(", ")}
                </dd>
              </div>
              <div>
                <dt>Prerequisites</dt>
                <dd>{item.what.prerequisites.join(", ")}</dd>
              </div>
            </dl>
          )}
        </section>

        <section
          className="card task-section"
          aria-labelledby={anchor("where")}
        >
          <h2 className="task-section-title" id={anchor("where")} tabIndex={-1}>
            <span className="task-num" aria-hidden>
              ②
            </span>
            <MapPin size={18} aria-hidden />
            WHERE TO FIND IT
          </h2>
          {engineMenu ? (
            <p className="muted small">
              Showing <strong>{engineNames[engine]}</strong>. Change the engine
              in the menu on the left.
            </p>
          ) : (
            <EngineTabs engine={engine} item={item} />
          )}
          {where && (
            <div className="stack">
              {!where.available && (
                <p className="task-note">
                  <strong>Not built into {engineNames[engine]}.</strong> Closest
                  alternative: {where.notes}
                </p>
              )}
              <p className="task-name">
                {glossary ? "In " + engineNames[engine] + " it is called " : ""}
                <strong>{where.name}</strong>
                {!where.verified && (
                  <span className="task-warn">
                    <TriangleAlert size={14} aria-hidden /> Check in your
                    version
                  </span>
                )}
              </p>
              <Breadcrumbs trails={where.breadcrumb} />
              {where.available && where.notes && <p>{where.notes}</p>}
              <figure className="task-shot">
                <div className="task-shot-frame">
                  <EditorPhoto
                    target={photo("where/" + engine + "/image")}
                    name={engine + "_panel"}
                    size="1000×560"
                    src={where.image}
                    alt={
                      engineNames[engine] +
                      " editor with the " +
                      where.panel +
                      " highlighted"
                    }
                  />
                  {where.image && <Highlights boxes={where.highlight} />}
                </div>
                <figcaption>
                  <span className="task-highlight" aria-hidden />
                  Highlighted panel: <strong>{where.panel}</strong>
                </figcaption>
              </figure>
              {where.docs && (
                <a href={where.docs} target="_blank" rel="noreferrer">
                  Official {engineNames[engine]} documentation
                </a>
              )}
            </div>
          )}
        </section>

        <section className="card task-section" aria-labelledby={anchor("how")}>
          <h2 className="task-section-title" id={anchor("how")} tabIndex={-1}>
            <span className="task-num" aria-hidden>
              ③
            </span>
            <ListOrdered size={18} aria-hidden />
            {glossary ? "HOW TO USE IT" : "HOW TO DO IT"}
          </h2>
          <p className="muted small">
            Steps for <strong>{engineNames[engine]}</strong>. Tick each step as
            you finish it; your progress is saved.
          </p>
          <ol className="task-steps">
            {steps.map((step, index) => {
              const done = checked.includes(index);
              return (
                <li
                  key={seed + index}
                  className={done ? "is-done" : ""}
                  id={anchor("step-" + (index + 1))}
                  tabIndex={-1}
                >
                  <label className="task-step-check">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={(event) =>
                        toggleStep(item.id, engine, index, event.target.checked)
                      }
                    />
                    <span className="task-step-num" aria-hidden>
                      {index + 1}
                    </span>
                    <span>{step.action}</span>
                  </label>
                  <div className="task-step-body">
                    <ol className="task-crumbs small" aria-label="Location">
                      <MapPin size={13} aria-hidden />
                      {chipsOf(step.where).map((part, n) => (
                        <li key={n}>
                          {n > 0 && (
                            <span className="task-crumb-sep" aria-hidden>
                              ▸
                            </span>
                          )}
                          <span className="task-chip">{part}</span>
                        </li>
                      ))}
                    </ol>
                    {(step.image || editing) && (
                      <figure className="task-step-photo">
                        <div className="task-shot-frame">
                          <EditorPhoto
                            target={photo(
                              "how/" + engine + "/steps/" + index + "/image",
                            )}
                            name={"step_" + (index + 1)}
                            size="1000×560"
                            src={step.image}
                            alt={"Step " + (index + 1) + ": " + step.action}
                          />
                          {step.image && <Highlights boxes={step.highlight} />}
                        </div>
                        <PhotoCaption lines={step.caption} />
                      </figure>
                    )}
                    {step.more?.map((extra, n) => (
                      <figure className="task-step-photo" key={extra.image}>
                        <Slot
                          name={"step_" + (index + 1) + "_" + (n + 2)}
                          size="1000×560"
                          src={extra.image}
                          alt={
                            "Step " +
                            (index + 1) +
                            ", photo " +
                            (n + 2) +
                            ": " +
                            (extra.caption[0] ?? step.action)
                          }
                        />
                        <PhotoCaption lines={extra.caption} />
                      </figure>
                    ))}
                    {step.code && <CodeSnippet snippet={step.code} />}
                    {step.see && (
                      <p className="task-see">
                        <Check size={14} aria-hidden /> You should now see:{" "}
                        {step.see}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {how?.code && <CodeSnippet snippet={how.code} />}
          {how?.video && (
            <figure className="task-video">
              <video
                controls
                preload="metadata"
                playsInline
                src={localPicture(how.video.src)}
                poster={localPicture(how.video.poster)}
                onError={fallbackToWeb(how.video.src)}
              />
              <figcaption>
                <strong>Watch the result.</strong> {how.video.caption}
              </figcaption>
            </figure>
          )}
          {how?.check && (
            <p className="task-see">
              <Check size={14} aria-hidden /> <strong>Check it worked:</strong>{" "}
              {how.check}
            </p>
          )}
          <div className="task-steps-done">
            <span role="status">
              {checked.length} of {steps.length} steps done
            </span>
            <Button
              variant="primary"
              disabled={stepsDone}
              onClick={() => {
                markDone(item.id, engine, steps.length);
                focusSection(anchor("questions"));
              }}
            >
              I've done it
            </Button>
          </div>
          {how?.mistakes.length ? (
            <div className="task-mistakes">
              <h3>Common mistakes</h3>
              <ul>
                {how.mistakes.map((mistake, index) => (
                  <li key={index}>
                    <span className="task-problem">{mistake.problem}</span>
                    <ArrowRight size={14} aria-hidden />
                    <span>{mistake.fix}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {item.practice && (
            <p className="task-practice">
              <strong>Try it in the app:</strong>{" "}
              <Link className="button" to={item.practice.to}>
                {item.practice.label}
              </Link>
            </p>
          )}
          {glossary && links.length > 0 && (
            <div>
              <h3>Used in these tasks</h3>
              <ul className="task-used">
                {links.map(({ id, entry }) => (
                  <li key={id}>
                    <Link to={itemRoute(id)}>{entry?.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section
          className="card task-section"
          aria-labelledby={anchor("questions")}
        >
          <h2
            className="task-section-title"
            id={anchor("questions")}
            tabIndex={-1}
          >
            <span className="task-num" aria-hidden>
              ④
            </span>
            <CircleHelp size={18} aria-hidden />
            QUESTIONS
          </h2>
          {!unlocked ? (
            <p className="task-locked">
              <Lock size={15} aria-hidden /> Finish the steps first. Tick every
              step or press “I've done it” to unlock {total} questions.
            </p>
          ) : (
            <p className="muted small">
              Answer {total} questions. Pass with {requiredCorrect(total)} of{" "}
              {total}. Passing on the first try earns a 1.5× bonus.
              {result.passed &&
                " Passed ✓ · best " + result.best + " of " + result.total + "."}
            </p>
          )}
          <div className="task-questions">
            {item.questions.map((question, index) => (
              <QuestionCard
                key={index + ":" + result.attempts}
                question={question}
                index={index}
                name={item.id + "-q" + index}
                answer={answers[index]}
                setAnswer={(answer) =>
                  setAnswers((current) =>
                    current.map((value, n) => (n === index ? answer : value)),
                  )
                }
                graded={graded}
                disabled={!unlocked || graded}
                onReview={() =>
                  focusSection(
                    question.review > 0
                      ? anchor(
                          "step-" + Math.min(question.review, steps.length),
                        )
                      : anchor("where"),
                  )
                }
              />
            ))}
          </div>
          <div className="task-steps-done">
            {graded ? (
              <>
                <strong role="status">
                  {correct} of {total} correct
                </strong>
                <Button onClick={retry}>Try again</Button>
              </>
            ) : (
              <Button
                variant="primary"
                disabled={!unlocked || !ready}
                onClick={grade}
              >
                Check answers
              </Button>
            )}
          </div>
          {message && (
            <p className="status" role="status">
              {message}
            </p>
          )}
        </section>

        {footer}
        <section className="card task-summary" aria-label="Task summary">
          <div>
            <h2>Summary</h2>
            <p>
              {glossary ? item.title + ": " : ""}
              {item.what.goal}
            </p>
            <p className="muted small">
              {checked.length} of {steps.length} steps ·{" "}
              {result.passed
                ? "Questions passed (" + result.best + "/" + result.total + ")"
                : result.attempts
                  ? "Questions not passed yet"
                  : "Questions not tried yet"}
            </p>
          </div>
          <div className="task-summary-actions">
            {next && (
              <Link className="button primary" to={next.to}>
                {next.label} <ArrowRight size={15} aria-hidden />
              </Link>
            )}
            <Link
              className="button quiet"
              to={"/help/bug?task=" + encodeURIComponent(reportTask)}
            >
              <Flag size={14} aria-hidden /> Report a mistake in this task
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
