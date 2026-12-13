import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Card, Heading, Status } from "../../components/ui";
import { InstructionLines } from "./instructions";
import { useSession } from "../account/session";
import { countTesters, reportDocx, reportLines } from "./study-report";
import {
  downloadStudyFile,
  feedbackFields,
  loadStudyRecords,
  saveStudyRecords,
  scoreSus,
  studyEvent,
  susItems,
  tasks,
  taskDirections,
  validStudyRecord,
  type StudyRecord,
  type StudyTask,
} from "./study-model";

const levels = ["New to game development", "Some experience", "Experienced"];
const scale = [1, 2, 3, 4, 5];

export function StudyPanel() {
  const [started, setStarted] = useState(false);
  const [tester, setTester] = useState("");
  const [experience, setExperience] = useState(levels[0]);
  const [demo, setDemo] = useState(false);
  const [measurements, setMeasurements] = useState<StudyTask[]>([]);
  const [complete, setComplete] = useState(false);
  const [difficulty, setDifficulty] = useState(3);
  const [comment, setComment] = useState("");
  const [saved, setSaved] = useState<StudyRecord>();
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState("");
  const clock = useRef({ start: 0, clicks: 0, seconds: 0, finished: false });
  const observed = useRef(new Set<string>());
  const platformer = useRef<string>();
  const usedShowMe = useRef(false);
  const step = measurements.length;
  useEffect(() => {
    if (!started || step >= tasks.length) return;
    clock.current = {
      start: performance.now(),
      clicks: 0,
      seconds: 0,
      finished: false,
    };
    observed.current.clear();
    const countClick = () => {
      if (!clock.current.finished) clock.current.clicks++;
    };
    const track = (event: Event) => {
      if (clock.current.finished) return;
      const { action, project } = (
        event as CustomEvent<{ action: string; project?: string }>
      ).detail;
      if (step === 0 && action === "create") platformer.current = project;
      if (step <= 2 && (!project || project !== platformer.current)) return;
      observed.current.add(action);
      const required = [
        ["create", "play"],
        ["jump"],
        ["coin", "wire"],
        ["diagnosis"],
        ["export"],
        ["pricing"],
      ][step];
      if (!required.every((item) => observed.current.has(item))) return;
      clock.current.seconds = Math.round(
        (performance.now() - clock.current.start) / 1000,
      );
      clock.current.finished = true;
      setComplete(true);
    };
    document.addEventListener("click", countClick, true);
    window.addEventListener(studyEvent, track);
    return () => {
      document.removeEventListener("click", countClick, true);
      window.removeEventListener(studyEvent, track);
    };
  }, [started, step]);

  const next = (success: boolean) => {
    setMeasurements((current) => [
      ...current,
      {
        seconds: clock.current.finished
          ? clock.current.seconds
          : Math.round((performance.now() - clock.current.start) / 1000),
        clicks: Math.max(
          0,
          clock.current.clicks - Number(!clock.current.finished),
        ),
        success,
        difficulty,
        comment,
        ...(!demo ? { usedShowMe: usedShowMe.current } : {}),
      },
    ]);
    setComplete(false);
    setDifficulty(3);
    setComment("");
    usedShowMe.current = false;
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (demo) {
      setFinished(true);
      return;
    }
    const record: StudyRecord = {
      id: crypto.randomUUID(),
      demo: false,
      consent: true,
      tester,
      experience,
      tasks: measurements,
      sus: susItems.map((_, index) => Number(data.get("sus" + index))),
      nps: Number(data.get("nps")),
      feedback: feedbackFields.map((_, index) =>
        String(data.get("feedback" + index) ?? ""),
      ),
    };
    if (!validStudyRecord(record)) {
      setError("Review the required questionnaire answers.");
      return;
    }
    try {
      saveStudyRecords([record]);
      setSaved(record);
      setFinished(true);
    } catch {
      setError("The browser could not save your responses.");
    }
  };
  return (
    <Card className="stack study-panel">
      <h2>MVP user testing</h2>
      {!started ? (
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            setStarted(true);
          }}
        >
          <p>
            The project team can review the task measurements and answers you
            choose to share. Use a tester code and avoid personal details in
            comments.
          </p>
          <label className="bar">
            <input type="checkbox" required /> I consent to take part.
          </label>
          <label>
            Tester code{" "}
            <input
              value={tester}
              onChange={(event) => setTester(event.target.value)}
              required
              pattern="[A-Za-z0-9_\-]{1,24}"
              maxLength={24}
            />
          </label>
          <label>
            Experience{" "}
            <select
              value={experience}
              onChange={(event) => setExperience(event.target.value)}
            >
              {levels.map((level) => (
                <option key={level}>{level}</option>
              ))}
            </select>
          </label>
          <label className="bar">
            <input
              type="checkbox"
              checked={demo}
              onChange={(event) => setDemo(event.target.checked)}
            />{" "}
            Demo mode (excluded from reports)
          </label>
          <button className="button primary">Start testing</button>
        </form>
      ) : finished ? (
        <>
          <Status>
            {demo
              ? "Demo complete. No results were stored."
              : "Your session is saved on this device."}
          </Status>
          {saved && (
            <button
              className="button"
              onClick={() =>
                downloadStudyFile(
                  "tester-results.json",
                  JSON.stringify([saved], null, 2),
                  "application/json",
                )
              }
            >
              Send results (download JSON to share)
            </button>
          )}
        </>
      ) : step < tasks.length ? (
        <>
          <p>
            {demo && "Demo · "}Task {step + 1} of {tasks.length}
          </p>
          <InstructionLines
            instruction={{
              what: tasks[step],
              where: taskDirections[step][0],
              target: taskDirections[step][1],
              route: step === 5 ? "/pro" : "/create",
            }}
            onHelp={() => {
              if (!demo) usedShowMe.current = true;
            }}
          />
          {step === 0 && <Link to="/create">Open Create</Link>}
          {step === 5 && <Link to="/pro">Open plan comparison</Link>}
          {complete && <Status>Task detected.</Status>}
          <label>
            Difficulty (1 easy, 5 hard){" "}
            <select
              value={difficulty}
              onChange={(event) => setDifficulty(Number(event.target.value))}
            >
              {scale.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Comment{" "}
            <textarea
              value={comment}
              maxLength={2000}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          <button className="button" onClick={() => next(complete)}>
            {complete ? "Next task" : "Continue without completing"}
          </button>
        </>
      ) : (
        <form className="stack" onSubmit={submit}>
          <h3>Final questionnaire</h3>
          <p>
            For each statement, 1 means strongly disagree and 5 means strongly
            agree.
          </p>
          {susItems.map((item, index) => (
            <label key={item}>
              {item}
              <select name={"sus" + index} required defaultValue="">
                <option value="">Choose</option>
                {scale.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            How likely are you to recommend this app? (0–10){" "}
            <input name="nps" type="number" min={0} max={10} required />
          </label>
          {feedbackFields.map((field, index) => (
            <label key={field}>
              {field}
              <textarea name={"feedback" + index} maxLength={2000} />
            </label>
          ))}
          <button className="button primary">Finish session</button>
        </form>
      )}
      {error && <Status error>{error}</Status>}
    </Card>
  );
}

const csvValue = (value: unknown) => {
  const text = String(value);
  return (
    '"' +
    (/^[\s]*[=+\-@]/.test(text) ? "'" : "") +
    text.replaceAll('"', '""') +
    '"'
  );
};

export function StudyResults() {
  const role = useSession((state) => state.user?.role);
  const [query, setQuery] = useSearchParams();
  const [records, setRecords] = useState(loadStudyRecords);
  const [message, setMessage] = useState("");
  if (role !== "admin")
    return (
      <Heading title="User testing" subtitle="Administrator access required." />
    );
  return (
    <Card className="stack">
      <Heading title="User testing results" />
      <button
        className="button"
        aria-pressed={query.get("demo") === "1"}
        onClick={() => setQuery(query.get("demo") === "1" ? {} : { demo: "1" })}
      >
        {query.get("demo") === "1" ? "Hide demo data" : "Show demo data"}
      </button>
      {query.get("demo") === "1" && (
        <section className="stack" aria-label="Demo data">
          <h3>Demo data</h3>
          <p>
            Illustrative dashboard preview. Excluded from exports, reports and
            participant counts.
          </p>
          <table>
            <thead>
              <tr>
                <th scope="col">Example metric</th>
                <th scope="col">Sample display</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Task completion</th>
                <td>4 of 6</td>
              </tr>
              <tr>
                <th scope="row">Usability score</th>
                <td>75 / 100</td>
              </tr>
            </tbody>
          </table>
        </section>
      )}
      <p>
        {records.length} consented sessions. A report needs five distinct tester
        codes.
      </p>
      <div className="studio-tools">
        <button
          className="button"
          disabled={countTesters(records) < 5}
          onClick={() =>
            downloadStudyFile(
              "MVP_User_Testing_Report.md",
              reportLines(records).join("\n"),
              "text/markdown",
            )
          }
        >
          Download report (Markdown)
        </button>
        <button
          className="button"
          disabled={countTesters(records) < 5}
          onClick={() =>
            downloadStudyFile(
              "MVP_User_Testing_Report.docx",
              new Uint8Array(reportDocx(reportLines(records))),
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
          }
        >
          Download report (Word)
        </button>
      </div>
      <ul>
        {records.map((record) => (
          <li key={record.id}>
            {record.tester} · SUS {scoreSus(record.sus)} ·{" "}
            {record.tasks.filter((task) => task.success).length}/{tasks.length}{" "}
            tasks
          </li>
        ))}
      </ul>
      <button
        className="button"
        onClick={() =>
          downloadStudyFile(
            "tester-results.json",
            JSON.stringify(records, null, 2),
            "application/json",
          )
        }
      >
        Export JSON
      </button>
      <button
        className="button"
        onClick={() => {
          const rows = [
            [
              "Tester",
              "Experience",
              "Task",
              "Seconds",
              "Clicks",
              "Success",
              "Difficulty",
              "Comment",
              "SUS",
              "NPS rating",
              ...feedbackFields,
            ],
            ...records.flatMap((record) =>
              record.tasks.map((task, index) => [
                record.tester,
                record.experience,
                index + 1,
                task.seconds,
                task.clicks,
                task.success,
                task.difficulty,
                task.comment,
                scoreSus(record.sus),
                record.nps,
                ...record.feedback,
              ]),
            ),
          ];
          downloadStudyFile(
            "tester-results.csv",
            rows.map((row) => row.map(csvValue).join(",")).join("\r\n"),
            "text/csv",
          );
        }}
      >
        Export CSV
      </button>
      <label>
        Import results{" "}
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            try {
              if (file.size > 2_000_000) throw new Error();
              const data: unknown = JSON.parse(await file.text());
              if (
                !Array.isArray(data) ||
                !data.length ||
                !data.every(validStudyRecord)
              )
                throw new Error();
              setRecords(saveStudyRecords(data));
              setMessage("Imported consented sessions.");
            } catch {
              setMessage(
                "Choose a valid JSON export of consented sessions under 2 MB.",
              );
            }
            event.target.value = "";
          }}
        />
      </label>
      {message && <Status>{message}</Status>}
    </Card>
  );
}
