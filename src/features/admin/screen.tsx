import { appConfig } from "../../app.config";
import { kindLabels } from "../rewards/collection";
import { TrainingAdmin } from "./training";
import { StepEditor } from "./step-editor";
import { LessonText } from "../../components/lesson-text";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button, Card, Heading, Slot, Status } from "../../components/ui";
import { backend, checked } from "../../services/supabase";
import {
  categories,
  type Lesson,
  type Role,
  type Step,
  type Term,
} from "../learning/model";
import { Badge } from "../../components/ui";
import {
  useAdmin,
  useAdminActions,
  type ConfigData,
  type Dataset,
  type EditablePath,
  type Summary,
} from "./data";
import { Media, Users } from "./people-media";
import {
  Editor,
  MediaField,
  NumberField,
  OrderList,
  Text,
  Toggle,
} from "./forms";

const sections = [
  "Dashboard",
  "Branding",
  "Paths & Lessons",
  "Glossary",
  "Knowledge Questions",
  "Code Lab Exercises",
  "Media Library",
  "Plans & Pricing",
  "Rewards & Quests & Shop",
  "Users",
  "App Settings",
] as const;
type Section = (typeof sections)[number];
const idFrom = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);
function keyFor(title: string) {
  const key = idFrom(title);
  if (!key) throw new Error("Use at least one letter or number in the title.");
  return key + "-" + crypto.randomUUID().slice(0, 8);
}
export function Admin({ role }: { role: Role }) {
  if (role !== "admin")
    return (
      <>
        <Heading title="Admin" subtitle="Administrator access required." />
        <Link className="button" to="/signin">
          Sign in
        </Link>
      </>
    );
  return <AdminWorkspace />;
}
function AdminWorkspace() {
  const [section, setSection] = useState<Section>("Dashboard");
  const result = useAdmin();
  return (
    <>
      <Heading
        title="Admin"
        subtitle="Manage the learning catalog, accounts, and app settings."
      />
      <nav className="bar admin-tabs" aria-label="Admin sections">
        {sections.map((s) => (
          <Button
            key={s}
            className="chip"
            aria-pressed={s === section}
            onClick={() => setSection(s)}
          >
            {s}
          </Button>
        ))}
      </nav>
      {result.isPending ? (
        <div className="skeleton" aria-label="Loading admin workspace" />
      ) : result.isError ? (
        <Status error>{result.error.message}</Status>
      ) : (
        <AdminSection section={section} data={result.data} />
      )}
    </>
  );
}
function AdminSection({ section, data }: { section: Section; data: Dataset }) {
  if (section === "Knowledge Questions")
    return <TrainingAdmin mode="questions" data={data} />;
  if (section === "Code Lab Exercises")
    return <TrainingAdmin mode="exercises" data={data} />;
  if (section === "Dashboard") return <Dashboard />;
  if (section === "Paths & Lessons") return <Content data={data} />;
  if (section === "Glossary") return <GlossaryAdmin terms={data.glossary} />;
  if (section === "Media Library") return <Media data={data} />;
  if (section === "Users") return <Users />;
  if (section === "Branding")
    return <Branding initial={data.settings.branding} />;
  if (section === "Plans & Pricing")
    return <PricingAdmin initial={data.settings.pricing} />;
  if (section === "Rewards & Quests & Shop")
    return <RewardsAdmin initial={data.settings.rewards} />;
  return <AppSettings initial={data.settings.app} />;
}
function Dashboard() {
  const query = useQuery({
    queryKey: ["admin", "summary"],
    queryFn: () => checked(backend().rpc("admin_summary")) as Promise<Summary>,
  });
  if (query.isError) return <Status error>{query.error.message}</Status>;
  if (!query.data)
    return <div className="skeleton" aria-label="Loading dashboard" />;
  const stats = query.data;
  const max = Math.max(1, ...stats.chart.map((d) => d.count));
  return (
    <>
      <div className="grid">
        {[
          ["Users", stats.users],
          ["Creator Tier subscribers", stats.subscribers],
          ["Lesson completions", stats.completed],
        ].map(([label, value]) => (
          <Card className="stat" key={label}>
            <h3>{label}</h3>
            <strong>{value}</strong>
          </Card>
        ))}
      </div>
      <div className="split dashboard-stats">
        <Card>
          <h2>Lesson completions · Last 14 days</h2>
          <div
            className="chart"
            role="img"
            aria-label={stats.chart
              .map((d) => d.date + ": " + d.count)
              .join(", ")}
          >
            {stats.chart.map((d) => (
              <span
                key={d.date}
                title={d.date + " · " + d.count}
                style={{ height: Math.max(2, (100 * d.count) / max) + "%" }}
              />
            ))}
          </div>
        </Card>
        <Card>
          <h2>Recorded Stripe revenue</h2>
          {Object.entries(stats.revenue).length ? (
            Object.entries(stats.revenue).map(([currency, minor]) => (
              <p key={currency}>
                {currency.toUpperCase()} {minor.toLocaleString()} minor units
              </p>
            ))
          ) : (
            <p>No paid invoices recorded.</p>
          )}
        </Card>
      </div>
    </>
  );
}
function Content({ data }: { data: Dataset }) {
  const [pathId, setPath] = useState(data.paths[0]?.id ?? "");
  const [lessonId, setLesson] = useState("");
  const actions = useAdminActions();
  const path = data.paths.find((p) => p.id === pathId);
  const lessons = data.lessons.filter((l) => l.path_id === pathId);
  const lesson = lessons.find((l) => l.id === lessonId);
  function select(id: string) {
    setPath(id);
    setLesson("");
  }
  return (
    <div className="admin-columns">
      <div className="stack">
        <Card>
          <div className="row">
            <h2>Paths</h2>
            <Button onClick={() => select("")}>New path</Button>
          </div>
          <OrderList
            rows={data.paths}
            selected={pathId}
            select={select}
            reorder={(ids) => actions.order("paths", ids)}
          />
        </Card>
        {path && (
          <Card>
            <div className="row">
              <h2>Lessons</h2>
              <Button onClick={() => setLesson("new")}>New lesson</Button>
            </div>
            <OrderList
              rows={lessons}
              selected={lessonId}
              select={setLesson}
              reorder={(ids) => actions.order("lessons", ids, pathId)}
            />
          </Card>
        )}
      </div>
      <div>
        {path && lessonId ? (
          <LessonEditor
            key={pathId + lessonId}
            parent={path}
            lesson={lesson}
            count={lessons.length}
            onSaved={setLesson}
            onDeleted={() => setLesson("")}
          />
        ) : (
          <PathEditor
            key={pathId}
            path={path}
            count={data.paths.length}
            onSaved={select}
            onDeleted={() => select("")}
          />
        )}
      </div>
    </div>
  );
}
function PathEditor({
  path,
  count,
  onSaved,
  onDeleted,
}: {
  path?: EditablePath;
  count: number;
  onSaved: (id: string) => void;
  onDeleted: () => void;
}) {
  const actions = useAdminActions();
  const [row, set] = useState<EditablePath>(
    path ?? {
      id: "",
      title: "",
      description: "",
      pro: false,
      category: "Unity",
      difficulty: "Beginner",
      position: count,
      cover: "",
    },
  );
  const patch = (p: Partial<EditablePath>) => set({ ...row, ...p });
  return (
    <Editor
      title={path ? "Edit path" : "New path"}
      save={async () => {
        const id = row.id || keyFor(row.title);
        await actions.save("paths", { ...row, id });
        if (!path) onSaved(id);
      }}
      remove={
        path
          ? async () => {
              await actions.remove("paths", path.id);
              onDeleted();
            }
          : undefined
      }
    >
      <Text
        label="Path title"
        value={row.title}
        set={(title) => patch({ title })}
        required
      />
      <Text
        label="Path description"
        value={row.description}
        set={(description) => patch({ description })}
        multiline
      />
      <div className="split">
        <label className="field">
          Category
          <select
            value={row.category}
            onChange={(e) => patch({ category: e.target.value })}
          >
            {categories.slice(1).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Difficulty
          <select
            value={row.difficulty}
            onChange={(e) => patch({ difficulty: e.target.value })}
          >
            {["Beginner", "Intermediate", "Advanced"].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
      </div>
      <Toggle
        label="Creator Tier path"
        value={row.pro}
        set={(pro) => patch({ pro })}
      />
      <MediaField
        label="Cover image"
        value={row.cover}
        set={(cover) => patch({ cover })}
      />
      {path && (
        <Link className="text-link" to={"/paths/" + path.id}>
          Open published path
        </Link>
      )}
    </Editor>
  );
}
const emptyStep: Step = {
  title: "Step 1",
  text: "",
  code: "",
  language: "plaintext",
  image: "",
};
function LessonEditor({
  parent,
  lesson,
  count,
  onSaved,
  onDeleted,
}: {
  parent: EditablePath;
  lesson?: Lesson;
  count: number;
  onSaved: (id: string) => void;
  onDeleted: () => void;
}) {
  const actions = useAdminActions();
  const [preview, setPreview] = useState(false);
  const [row, set] = useState<Lesson>(
    lesson ?? {
      id: "",
      path_id: parent.id,
      title: "",
      pro: parent.pro,
      position: count,
      duration: 10,
      steps: [emptyStep],
      quiz: { question: "", choices: ["", "", ""], answer: 0 },
      video: "",
    },
  );
  const patch = (p: Partial<Lesson>) => set({ ...row, ...p });
  const patchStep = (index: number, p: Partial<Step>) =>
    patch({
      steps: row.steps.map((step, i) =>
        i === index ? { ...step, ...p } : step,
      ),
    });
  const paid = parent.pro || row.pro;
  return (
    <Editor
      title={lesson ? "Edit lesson" : "New lesson"}
      save={async () => {
        if (row.quiz.choices.some((c) => !c.trim()))
          throw new Error("Fill in all quiz choices.");
        const id = row.id || keyFor(row.title);
        await actions.save("lessons", { ...row, id });
        if (!lesson) onSaved(id);
      }}
      remove={
        lesson
          ? async () => {
              await actions.remove("lessons", lesson.id);
              onDeleted();
            }
          : undefined
      }
    >
      <Text
        label="Lesson title"
        value={row.title}
        set={(title) => patch({ title })}
        required
      />
      <NumberField
        label="Duration in minutes"
        value={row.duration}
        min={1}
        max={600}
        set={(duration) => patch({ duration })}
      />
      <Toggle
        label="Creator Tier lesson"
        value={row.pro}
        set={(pro) => patch({ pro })}
      />
      <MediaField
        label="Creator Tier video"
        privateAsset
        accept="video/mp4,video/webm"
        value={row.video}
        set={(video) => patch({ video })}
      />
      {row.steps.map((step, index) => (
        <div className="card stack" key={index}>
          <div className="row">
            <h3>Step {index + 1}</h3>
            <Button
              type="button"
              disabled={row.steps.length === 1}
              onClick={() =>
                patch({ steps: row.steps.filter((_, i) => i !== index) })
              }
            >
              Remove step
            </Button>
          </div>
          <Text
            label="Step title"
            value={step.title}
            set={(title) => patchStep(index, { title })}
            required
          />
          <StepEditor
            value={step.text}
            set={(text) => patchStep(index, { text })}
          />
          <Text
            label="Code"
            multiline
            value={step.code}
            set={(code) => patchStep(index, { code })}
          />
          <Text
            label="Code language"
            value={step.language}
            set={(language) => patchStep(index, { language })}
          />
          <MediaField
            key={String(paid)}
            privateAsset={paid}
            label="Step image"
            value={step.image}
            set={(image) => patchStep(index, { image })}
          />
        </div>
      ))}
      <Button
        type="button"
        onClick={() =>
          patch({
            steps: [
              ...row.steps,
              { ...emptyStep, title: "Step " + (row.steps.length + 1) },
            ],
          })
        }
      >
        Add step
      </Button>
      <Text
        label="Quiz question"
        value={row.quiz.question}
        set={(question) => patch({ quiz: { ...row.quiz, question } })}
        required
      />
      {row.quiz.choices.map((choice, index) => (
        <div className="row" key={index}>
          <label className="bar">
            <input
              type="radio"
              name="correct-choice"
              checked={row.quiz.answer === index}
              onChange={() => patch({ quiz: { ...row.quiz, answer: index } })}
            />{" "}
            Correct
          </label>
          <Text
            required
            label={"Choice " + (index + 1)}
            value={choice}
            set={(value) =>
              patch({
                quiz: {
                  ...row.quiz,
                  choices: row.quiz.choices.map((current, i) =>
                    i === index ? value : current,
                  ),
                },
              })
            }
          />
        </div>
      ))}
      <Button type="button" onClick={() => setPreview(!preview)}>
        {preview ? "Close preview" : "Preview draft"}
      </Button>
      {preview && (
        <Card>
          <div className="row">
            <h3>{row.title}</h3>
            <Badge pro={paid} />
          </div>
          {row.steps.map((step, i) => (
            <div className="list-item" key={i}>
              <h3>{step.title}</h3>
              <p className="preserve">
                <LessonText text={step.text} />
              </p>
              {step.code && <pre>{step.code}</pre>}
              <Slot
                name="lesson_image"
                size="960×540"
                src={step.image.startsWith("pro-media/") ? "" : step.image}
              />
            </div>
          ))}
          <p>{row.quiz.question}</p>
        </Card>
      )}
    </Editor>
  );
}
function GlossaryAdmin({ terms }: { terms: Term[] }) {
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  return (
    <div className="admin-columns">
      <Card>
        <div className="row">
          <h2>Glossary entries</h2>
          <Button onClick={() => setSelected("")}>New term</Button>
        </div>
        <Text label="Find a term" value={search} set={setSearch} />
        <div className="stack admin-list">
          {terms
            .filter((t) => t.term.toLowerCase().includes(search.toLowerCase()))
            .map((t) => (
              <Button
                key={t.id}
                aria-pressed={t.id === selected}
                onClick={() => setSelected(t.id)}
              >
                {t.term}
              </Button>
            ))}
        </div>
      </Card>
      <TermEditor
        key={selected}
        term={terms.find((t) => t.id === selected)}
        changed={setSelected}
      />
    </div>
  );
}
function TermEditor({
  term,
  changed,
}: {
  term?: Term;
  changed: (id: string) => void;
}) {
  const actions = useAdminActions();
  const [row, set] = useState<Term>(
    term ?? { id: "", term: "", category: "", definition: "", image: "" },
  );
  return (
    <Editor
      title={term ? "Edit glossary term" : "New glossary term"}
      save={async () => {
        const id = row.id || keyFor(row.term);
        await actions.save("glossary", { ...row, id });
        if (!term) changed(id);
      }}
      remove={
        term
          ? async () => {
              await actions.remove("glossary", term.id);
              changed("");
            }
          : undefined
      }
    >
      <Text
        label="Term"
        required
        value={row.term}
        set={(term) => set({ ...row, term })}
      />
      <Text
        label="Category"
        required
        value={row.category}
        set={(category) => set({ ...row, category })}
      />
      <Text
        label="Definition"
        required
        multiline
        value={row.definition}
        set={(definition) => set({ ...row, definition })}
      />
      <MediaField
        label="Tooltip image"
        value={row.image}
        set={(image) => set({ ...row, image })}
      />
    </Editor>
  );
}
function Branding({ initial }: { initial: ConfigData["branding"] }) {
  const actions = useAdminActions();
  const [row, set] = useState(initial);
  return (
    <Editor title="Branding" save={() => actions.settings("branding", row)}>
      <Text
        required
        label="App name"
        value={row.name}
        set={(name) => set({ ...row, name })}
      />
      <Text
        label="Tagline"
        value={row.tagline}
        set={(tagline) => set({ ...row, tagline })}
      />
      {(["logo", "icon", "hero"] as const).map((key, i) => (
        <MediaField
          key={key}
          label={
            ["Logo · 240×60", "App icon · 256×256", "Hero banner · 1200×600"][i]
          }
          value={row[key]}
          set={(value) => set({ ...row, [key]: value })}
        />
      ))}
    </Editor>
  );
}
function PricingAdmin({ initial }: { initial: ConfigData["pricing"] }) {
  const actions = useAdminActions();
  const [row, set] = useState(initial);
  return (
    <Editor
      title="Plans & Pricing"
      save={async () => {
        if (!/^[A-Z]{3}$/.test(row.currency))
          throw new Error("Use a three-letter currency code.");
        await actions.settings("pricing", row);
      }}
    >
      <p>
        Keep the displayed prices aligned with the configured Stripe prices.
        Native builds display prices from the app store.
      </p>
      <NumberField
        label="Weekly display price (Learner Plus)"
        value={row.weekly ?? 1}
        set={(weekly) => set({ ...row, weekly })}
      />
      <NumberField
        label="Monthly display price"
        value={row.monthly}
        set={(monthly) => set({ ...row, monthly })}
      />
      <NumberField
        label="Yearly display price"
        value={row.yearly}
        set={(yearly) => set({ ...row, yearly })}
      />
      <Text
        label="Currency"
        value={row.currency}
        set={(currency) => set({ ...row, currency: currency.toUpperCase() })}
      />
    </Editor>
  );
}
function RewardsAdmin({ initial }: { initial: ConfigData["rewards"] }) {
  const actions = useAdminActions();
  const [text, set] = useState(JSON.stringify(initial, null, 2));
  return (
    <Editor
      title="Rewards, Quests & Shop"
      save={async () => {
        const value = JSON.parse(text) as ConfigData["rewards"];
        const integer = (n: number, min = 0, max = 10000) =>
          Number.isInteger(n) && n >= min && n <= max;
        const unique = (values: { id: string }[]) =>
          new Set(values.map((v) => v.id)).size === values.length &&
          values.every((v) => /^[a-z0-9-]+$/.test(v.id));
        if (
          value.rules.check_in.length !== 7 ||
          !value.rules.check_in.every((n) => integer(n)) ||
          !integer(value.rules.level_xp, 1) ||
          !integer(value.rules.step_xp) ||
          !integer(value.rules.quiz_xp) ||
          !integer(value.rules.complete_xp)
        )
          throw new Error("Use seven check-in amounts and valid XP rules.");
        if (
          !unique(value.quests) ||
          !unique(value.shop) ||
          !unique(value.achievements) ||
          !value.quests.every(
            (q) =>
              q.title &&
              ["daily", "weekly", "monthly"].includes(q.period) &&
              ["step", "quiz", "complete"].includes(q.kind) &&
              integer(q.target, 1) &&
              integer(q.gems),
          ) ||
          !value.shop.every(
            (i) =>
              i.title &&
              Object.keys(kindLabels).includes(i.kind) &&
              integer(i.price, i.earn ? 0 : 1, 100000) &&
              (!i.earn ||
                (["level", "streak", "tasks", "courses", "terms"].includes(
                  i.earn.by,
                ) &&
                  integer(i.earn.at, 1, 100000))),
          ) ||
          !value.achievements.every(
            (a) =>
              a.title &&
              ["step", "quiz", "complete"].includes(a.kind) &&
              integer(a.target, 1),
          )
        )
          throw new Error("Review item IDs, types, prices and targets.");
        if (value.shop.some((i) => i.kind === "freeze" && i.id !== "freeze"))
          throw new Error("Keep the streak freeze ID set to freeze.");
        await actions.settings("rewards", value);
      }}
    >
      <label className="field">
        Reward configuration
        <textarea
          rows={24}
          required
          value={text}
          onChange={(e) => set(e.target.value)}
        />
      </label>
    </Editor>
  );
}
function AppSettings({ initial }: { initial: ConfigData["app"] }) {
  const actions = useAdminActions();
  const [row, set] = useState(initial);
  return (
    <Editor
      title="App Settings"
      save={() => {
        if (row.minimumVersion && !/^\d+\.\d+\.\d+$/.test(row.minimumVersion))
          throw new Error("Use a minimum version such as 0.3.0.");
        const release = row.androidRelease;
        if (
          (release?.url || release?.version) &&
          (!/^\d+\.\d+\.\d+$/.test(release.version) ||
            !release.url.startsWith("https://"))
        )
          throw new Error(
            "Enter an Android version and an HTTPS download URL.",
          );
        return actions.settings("app", row);
      }}
    >
      <p>Current app version · {appConfig.version}</p>
      <Text
        label="Minimum required version"
        value={row.minimumVersion ?? ""}
        set={(minimumVersion) => set({ ...row, minimumVersion })}
      />
      <Text
        label="Android release version"
        value={row.androidRelease?.version ?? ""}
        set={(version) =>
          set({
            ...row,
            androidRelease: { version, url: row.androidRelease?.url ?? "" },
          })
        }
      />
      <Text
        label="Android APK URL"
        value={row.androidRelease?.url ?? ""}
        set={(url) =>
          set({
            ...row,
            androidRelease: { version: row.androidRelease?.version ?? "", url },
          })
        }
      />
      <Toggle
        label="Maintenance mode"
        value={row.maintenance}
        set={(maintenance) => set({ ...row, maintenance })}
      />
      <Text
        label="Announcement"
        multiline
        value={row.announcement}
        set={(announcement) => set({ ...row, announcement })}
      />
    </Editor>
  );
}
