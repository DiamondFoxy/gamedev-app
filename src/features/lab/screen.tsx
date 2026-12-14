import { afterSignIn, signInPath, useSession } from "../account/session";
import { localAvailable } from "../account/provider";
import { HelpLink } from "../help/screen";
import { InlineText } from "../admin/inline";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Check, Code, Copy, Download, X } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import {
  Badge,
  Button,
  Card,
  Heading,
  Locked,
  Status,
} from "../../components/ui";
import { useCatalog } from "../learning/catalog";
import { canRead, type Role } from "../learning/model";
import { QuestionCard } from "../knowledge/screen";
import { useKnowledge } from "../knowledge/service";
import { downloadBlob } from "../pro/downloads";
import { platform } from "../pro/platform";
import { useEngines, type Editor } from "../engine/screen";
import {
  fileName,
  languages,
  tracks,
  type ExerciseSummary,
  type Result,
  type Track,
} from "./model";
import { useExercise, useLabCatalog, useSnippets } from "./service";
import { explainLines } from "./explain";
const LabEditor = lazy(() => import("./editor"));

function download(script: string, name: string) {
  downloadBlob(new Blob([script], { type: "text/plain;charset=utf-8" }), name);
}
export function CodeLab({ role }: { role: Role }) {
  const [params, setParams] = useSearchParams();
  const catalog = useLabCatalog();
  const chosen = params.get("exercise");
  const selectedTrack = params.get("track");
  const selected = catalog.data?.find((exercise) => exercise.id === chosen);
  const track =
    selected?.track ??
    ((selectedTrack && selectedTrack in tracks
      ? selectedTrack
      : "unity") as Track);
  const list = catalog.data?.filter((item) => item.track === track) ?? [];
  const exercise = selected ?? list[0];
  return (
    <>
      <HelpLink article="code-lab" />
      <Heading
        title="Code Lab"
        subtitle="Practise game development with guided exercises and a live web playground."
      >
        <Link className="button" to="/my-code">
          <Code size={16} /> My Code
        </Link>
      </Heading>
      <nav aria-label="Code Lab tracks" className="bar filters">
        {(Object.keys(tracks) as Track[]).map((key) => (
          <Button
            className="chip"
            aria-pressed={track === key}
            key={key}
            onClick={() => setParams({ track: key })}
          >
            {tracks[key]}
            {key === "unity"
              ? " (C#)"
              : key === "godot"
                ? " (GDScript)"
                : key === "unreal"
                  ? " (C++ & Blueprints)"
                  : ""}
          </Button>
        ))}
      </nav>
      {catalog.isError ? (
        <Status error>{catalog.error.message}</Status>
      ) : catalog.isPending ? (
        <div className="skeleton" aria-label="Loading Code Lab" />
      ) : list.length === 0 ? (
        <Status>No exercises for this track.</Status>
      ) : (
        <>
          <label className="field lab-picker">
            Choose an exercise
            <select
              value={exercise?.id ?? ""}
              onChange={(event) =>
                setParams({ track, exercise: event.target.value })
              }
            >
              {list.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                  {item.pro ? " · Creator Tier" : ""}
                </option>
              ))}
            </select>
          </label>
          {exercise &&
            (canRead(role, exercise.pro) ? (
              <ExercisePane key={exercise.id} summary={exercise} />
            ) : (
              <Card>
                <Badge pro />
                <h2>{exercise.title}</h2>
                <p>{exercise.instructions}</p>
                <Link className="button primary" to="/pro">
                  <Locked />
                </Link>
              </Card>
            ))}
        </>
      )}
    </>
  );
}
function ExercisePane({ summary }: { summary: ExerciseSummary }) {
  const { exercise, progress, hints, code, draft, check, hint, solution } =
    useExercise(summary.id);
  const { data } = useCatalog();
  const { save } = useSnippets();
  const isGuest = useSession((state) => state.status === "guest");
  const location = useLocation();
  const navigate = useNavigate();
  const { recent, saved } = useEngines();
  const knowledge = useKnowledge(undefined, summary.id);
  const [checks, setChecks] = useState<Result[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState(summary.title);
  const preview = useRef<HTMLIFrameElement>(null);
  const [previewReady, setPreviewReady] = useState(false);
  useEffect(() => {
    if (summary.track !== "web" || !previewReady) return;
    const timer = window.setTimeout(() => {
      preview.current?.contentWindow?.postMessage(
        { kind: "game-preview", code },
        "*",
      );
    }, 400);
    return () => window.clearTimeout(timer);
  }, [code, previewReady, summary.track]);
  async function run(work: () => Promise<void>) {
    setStatus("");
    setError(false);
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setError(true);
      setStatus(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    if (summary.track === "web") return;
    if (platform !== "desktop") {
      const file = new File([code], fileName(summary.language), {
        type: "text/plain",
      });
      if (navigator.canShare?.({ files: [file] }))
        await navigator.share({ title: summary.title, files: [file] });
      else download(code, file.name);
      setStatus(
        "Open Code Lab on your desktop to send this script to an engine.",
      );
      return;
    }
    const project = recent.find((project) => project.engine === summary.track);
    const editor =
      saved[summary.track] ??
      (await invoke<Editor[]>("detect_engines")).find(
        (editor) => editor.engine === summary.track,
      );
    if (!editor || !project)
      throw new Error("Open a project in Engine Connect first.");
    const result = await invoke<string>("send_lab_script", {
      engine: editor.engine,
      path: editor.path,
      project: project.path,
      language: summary.language,
      source: code,
    });
    setStatus("Script saved to " + result + ".");
  }
  if (exercise.isPending)
    return <div className="skeleton" aria-label="Loading exercise" />;
  if (exercise.isError || !exercise.data)
    return (
      <Status error>
        {exercise.error?.message ?? "This exercise is unavailable."}
      </Status>
    );
  const item = exercise.data;
  return (
    <>
      <div className="lab-workspace">
        <Card className="stack">
          <div id="lab-instructions">
            <div className="row">
              <Badge pro={item.pro} />
              <span className="tag">{languages[item.language]}</span>
            </div>
            <h2>
              <InlineText
                target={{
                  scope: "lab_exercises",
                  item: item.id,
                  field: "title",
                }}
                value={item.title}
              />
            </h2>
            <p>{item.instructions}</p>
          </div>
          <p className="small">
            Checks look for specific elements in your script. Open the project
            in its engine to compile and run it.
          </p>
          {Array.from(
            { length: item.hint_count ?? item.hints?.length ?? 0 },
            (_, index) => (
              <div key={index}>
                {hints[index] ? (
                  <p>{hints[index]}</p>
                ) : (
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await hint(index);
                      })
                    }
                  >
                    Hint {index + 1} · 5 gems
                  </Button>
                )}
              </div>
            ),
          )}
          <Button
            disabled={busy || progress.count < 3}
            onClick={() =>
              void run(async () => {
                draft(await solution());
                setStatus("Solution loaded into the editor.");
              })
            }
          >
            Show solution · {Math.min(progress.count, 3)}/3 tries
          </Button>
          <Link className="text-link" to="/engine">
            Open Engine Connect
          </Link>
        </Card>
        <Card className="stack">
          <h2>Script editor</h2>
          <Suspense
            fallback={
              <div className="skeleton" aria-label="Loading code editor" />
            }
          >
            <LabEditor
              code={code}
              change={draft}
              language={item.language}
              track={item.track}
              terms={data?.glossary ?? []}
              checks={checks}
            />
          </Suspense>
          <div className="bar">
            <Button
              variant="primary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  setChecks(await check(code));
                })
              }
            >
              Run checks
            </Button>
            <Button
              onClick={() => {
                draft(item.starter);
                setChecks([]);
                setShowExplanation(false);
              }}
            >
              Reset
            </Button>
            <Button
              aria-expanded={showExplanation}
              onClick={() => setShowExplanation(!showExplanation)}
            >
              Explain my code
            </Button>
            <Button
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await navigator.clipboard.writeText(code);
                  setStatus("Script copied.");
                })
              }
            >
              <Copy size={15} /> Copy
            </Button>
            <Button onClick={() => download(code, fileName(item.language))}>
              <Download size={15} /> Download
            </Button>
            {item.track !== "web" && (
              <Button disabled={busy} onClick={() => void run(send)}>
                {platform === "desktop"
                  ? "Send to Engine"
                  : "Share or download script"}
              </Button>
            )}
          </div>
          {showExplanation && (
            <section className="stack" aria-label="What it does">
              <h3>What it does</h3>
              <p>Offline explanation based on common code patterns.</p>
              <ul>
                {explainLines(code).map(({ line, text }) => (
                  <li key={line}>
                    Line {line} · {text}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <form
            className="bar"
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                await save({
                  title: title.trim(),
                  language: item.language,
                  exercise_id: item.id,
                  code,
                });
                setStatus("Saved to My Code.");
              });
            }}
          >
            <label className="field">
              Snippet name
              <input
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <Button disabled={busy || !title.trim()}>Save to My Code</Button>
            {localAvailable && isGuest && (
              <Button
                type="button"
                disabled={busy || !title.trim()}
                onClick={() => {
                  const route =
                    location.pathname + location.search + location.hash;
                  afterSignIn({
                    route,
                    run: () =>
                      save({
                        title: title.trim(),
                        language: item.language,
                        exercise_id: item.id,
                        code,
                      }),
                  });
                  navigate(signInPath(route));
                }}
              >
                Sign in and save
              </Button>
            )}
          </form>
          {checks.length > 0 && (
            <ul aria-label="Code check results" className="stack">
              {checks.map((result) => (
                <li key={result.label} className="bar">
                  <span className={result.passed ? "teal" : "error"}>
                    {result.passed ? <Check size={16} /> : <X size={16} />}
                  </span>
                  {result.passed ? "Pass" : "Fail"} · {result.label}
                </li>
              ))}
            </ul>
          )}
          {status && <Status error={error}>{status}</Status>}
        </Card>
      </div>
      {item.track === "web" && (
        <Card className="dashboard-stats">
          <h2>Live game canvas</h2>
          <iframe
            title="Live game canvas"
            className="lab-canvas"
            sandbox="allow-scripts"
            ref={preview}
            src={import.meta.env.BASE_URL + "lab-runner.html"}
            onLoad={() => setPreviewReady(true)}
          />
        </Card>
      )}
      <div className="section-title">
        <h2>Exercise knowledge check</h2>
      </div>
      {knowledge.error ? (
        <Status error>{knowledge.error.message}</Status>
      ) : !progress.passed ? (
        <Status>Pass the code checks to unlock this question.</Status>
      ) : knowledge.loading ? (
        <div className="skeleton" aria-label="Loading exercise questions" />
      ) : (
        knowledge.questions.map((question) => (
          <QuestionCard
            key={question.id}
            question={question}
            stats={knowledge.stats[question.id]}
            submit={knowledge.submit}
            review="#lab-instructions"
          />
        ))
      )}
    </>
  );
}
export function MyCode() {
  const { rows, loading, error, remove, rename } = useSnippets();
  const [feedback, setFeedback] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; value: string }>();
  return (
    <>
      <Heading
        title="My Code"
        subtitle="View, copy, or download your saved scripts."
      >
        <Link to="/code-lab" className="button">
          Open Code Lab
        </Link>
      </Heading>
      {error && <Status error>{error.message}</Status>}
      {feedback && <Status>{feedback}</Status>}
      {loading ? (
        <div className="skeleton" aria-label="Loading snippets" />
      ) : rows.length === 0 ? (
        <Status>Save a script from Code Lab to see it here.</Status>
      ) : (
        <div className="stack">
          {rows.map((row) => (
            <Card key={row.id}>
              <div className="row">
                <h2>{row.title}</h2>
                <span className="tag">{languages[row.language]}</span>
              </div>
              {renaming?.id === row.id && (
                <form
                  className="bar"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void rename(row.id, renaming.value).then(
                      () => {
                        setRenaming(undefined);
                        setFeedback("Snippet renamed.");
                      },
                      (error) => setFeedback(error.message),
                    );
                  }}
                >
                  <label>
                    Snippet name
                    <input
                      maxLength={100}
                      required
                      value={renaming.value}
                      onChange={(event) =>
                        setRenaming({ id: row.id, value: event.target.value })
                      }
                    />
                  </label>
                  <Button type="submit">Save name</Button>
                  <Button type="button" onClick={() => setRenaming(undefined)}>
                    Cancel
                  </Button>
                </form>
              )}
              <pre>
                <code>{row.code}</code>
              </pre>
              <div className="bar">
                <Button
                  onClick={() =>
                    void navigator.clipboard.writeText(row.code).then(
                      () => setFeedback("Copied."),
                      () => setFeedback("Clipboard unavailable."),
                    )
                  }
                >
                  Copy
                </Button>
                <Button
                  onClick={() => download(row.code, fileName(row.language))}
                >
                  Download
                </Button>{" "}
                <Button
                  onClick={() => setRenaming({ id: row.id, value: row.title })}
                >
                  Rename
                </Button>
                <Button
                  onClick={() => {
                    if (window.confirm("Delete this saved snippet?"))
                      void remove(row.id).catch((error) =>
                        setFeedback(error.message),
                      );
                  }}
                >
                  Delete snippet
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
