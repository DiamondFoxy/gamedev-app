import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Code,
  HelpCircle,
  Layers,
  ListChecks,
  Lock,
  Search,
  Settings,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useContent, mergeRows } from "./admin/local-data";
import { useEntitlementRole } from "./pro/entitlement";
import { articles } from "./help/articles";
import { useSupportConfig } from "./help/service";
import { localExercises } from "./lab/service";
import { localQuestions } from "./knowledge/service";
import { useCatalog } from "./learning/catalog";
import { engineSearch, termInstructions } from "./learning/engine-instructions";
import { canRead } from "./learning/model";
import { courses } from "./chapters/catalog";

const icons = {
  Paths: Layers,
  Lessons: BookOpen,
  Chapters: BookOpen,
  Steps: ListChecks,
  Questions: ListChecks,
  Glossary: BookOpen,
  "Code Lab": Code,
  Help: HelpCircle,
  Settings,
  Admin: Settings,
};
type Kind = keyof typeof icons;
type Entry = {
  kind: Kind;
  title: string;
  detail?: string;
  to: string;
  pro?: boolean;
};
const filters = [
  "All",
  "Lessons",
  "Steps",
  "Glossary",
  "Code Lab",
  "Help",
] as const;
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ـ/g, "");
const words = (s: string) => normalize(s).match(/[\p{L}\p{N}]+/gu) ?? [];

function fuzzy(word: string, token: string) {
  if (token.includes(word)) return true;
  if (word.length < 4 || Math.abs(word.length - token.length) > 1) return false;
  const [short, long] =
    word.length <= token.length ? [word, token] : [token, word];
  let i = 0,
    j = 0,
    edits = 0;
  while (i < short.length && j < long.length) {
    if (short[i] === long[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (short.length === long.length) {
      if (short[i] === long[j + 1] && short[i + 1] === long[j]) {
        i += 2;
        j += 2;
        continue;
      }
      i++;
    }
    j++;
  }
  return edits + long.length - j <= 1;
}

function Highlight({ value, query }: { value: string; query: string }) {
  const index = value.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0 || !query) return value;
  return (
    <>
      {value.slice(0, index)}
      <mark>{value.slice(index, index + query.length)}</mark>
      {value.slice(index + query.length)}
    </>
  );
}

export function GlobalSearch({ mobile = false }: { mobile?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        if (mobile !== window.matchMedia("(max-width: 767px)").matches) return;
        event.preventDefault();
        if (!dialog.current?.open) dialog.current?.showModal();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", show);
    return () => document.removeEventListener("keydown", show);
  }, [mobile]);
  return (
    <>
      <button
        className="button global-search-trigger"
        type="button"
        aria-label="Search the app"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <Search size={16} /> <span>Search</span> <kbd>Ctrl / ⌘ K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="global-search"
        aria-label="Search the app"
        onClose={() => setOpen(false)}
      >
        {open && <SearchResults close={() => dialog.current?.close()} />}
      </dialog>
    </>
  );
}

function SearchResults({ close }: { close: () => void }) {
  const role = useEntitlementRole();
  const navigate = useNavigate();
  const { data } = useCatalog();
  const published = useContent().data?.content;
  const help = useSupportConfig().data?.articles ?? articles;
  const id = useId();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [active, setActive] = useState(0);
  const [recent] = useState<string[]>(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("search-recent") ?? "[]",
      );
      return Array.isArray(stored)
        ? stored
            .filter((value): value is string => typeof value === "string")
            .slice(0, 6)
        : [];
    } catch {
      return [];
    }
  });
  const index = useMemo(() => {
    const lab = mergeRows(localExercises, published?.exercises);
    const lessonPath = new Map(data.paths.map((path) => [path.id, path]));
    const paid = (lesson: (typeof data.lessons)[number]) =>
      lesson.pro || lessonPath.get(lesson.path_id)?.pro;
    const entries: Entry[] = [
      ...data.paths.map((path): Entry => ({
        kind: "Paths",
        title: path.title,
        detail: path.description,
        to: "/paths/" + path.id,
        pro: path.pro,
      })),
      ...data.lessons.flatMap((lesson): Entry[] => [
        {
          kind: "Lessons",
          title: lesson.title,
          to: "/lesson/" + lesson.id,
          pro: paid(lesson),
        },
        ...lesson.steps.map((step, i): Entry => ({
          kind: "Steps",
          title: step.title,
          detail: lesson.title + " · " + step.text,
          to: "/lesson/" + lesson.id + "?step=" + (i + 1),
          pro: paid(lesson),
        })),
      ]),
      ...data.glossary.map((term): Entry => ({
        kind: "Glossary",
        title: term.term,
        detail: [
          term.definition,
          engineSearch(term.engines ?? termInstructions(term.id)?.engines),
        ]
          .filter(Boolean)
          .join(" · "),
        to: "/glossary?term=" + encodeURIComponent(term.term),
      })),
      ...lab.map((exercise): Entry => ({
        kind: "Code Lab",
        title: exercise.title,
        detail: exercise.instructions,
        to: "/code-lab?exercise=" + encodeURIComponent(exercise.id),
        pro: exercise.pro,
      })),
      ...help.map((article): Entry => ({
        kind: "Help",
        title: article.title,
        detail: article.body,
        to: "/help/faq?article=" + encodeURIComponent(article.id),
      })),
      ...["Display", "Appearance", "General", "Account", "About"].map(
        (title): Entry => ({
          kind: "Settings",
          title,
          to: "/settings?tab=" + title,
        }),
      ),
      ...courses.flatMap((course) =>
        course.topics.map(([title, detail], index): Entry => ({
          kind: "Chapters",
          title,
          detail: course.title + " · " + detail,
          to: "/chapters/" + course.id + "/" + (index + 1),
        })),
      ),
      {
        kind: "Settings",
        title: "Update",
        to: "/settings?tab=About&updates=1",
        detail: "Check for app and content updates",
      } satisfies Entry,
      ...(role === "admin"
        ? [
            "Dashboard",
            "Users",
            "Content",
            "Glossary",
            "Code Lab",
            "Media Library",
            "Rewards & Shop",
            "Plans & Pricing",
            "Appearance",
            "Support",
            "App Settings",
          ].map((title): Entry => ({
            kind: "Admin",
            title,
            to: "/admin?section=" + encodeURIComponent(title),
          }))
        : []),
    ];
    const byLesson = new Map(data.lessons.map((lesson) => [lesson.id, lesson]));
    const byLab = new Map(lab.map((exercise) => [exercise.id, exercise]));
    for (const question of mergeRows(localQuestions, published?.questions)) {
      const lesson = question.lesson_id
        ? byLesson.get(question.lesson_id)
        : undefined;
      const exercise = question.lab_id ? byLab.get(question.lab_id) : undefined;
      if (lesson)
        entries.push({
          kind: "Questions",
          title: question.prompt,
          detail: lesson.title,
          to:
            "/lesson/" +
            lesson.id +
            (question.step_index == null
              ? ""
              : "?step=" + (question.step_index + 1)),
          pro: paid(lesson),
        });
      else if (exercise)
        entries.push({
          kind: "Questions",
          title: question.prompt,
          detail: exercise.title,
          to: "/code-lab?exercise=" + encodeURIComponent(exercise.id),
          pro: exercise.pro,
        });
    }
    return entries.map((entry) => ({
      entry,
      title: normalize(entry.title),
      tokens: [...new Set(words(entry.title + " " + (entry.detail ?? "")))],
    }));
  }, [data, help, role, published?.exercises, published?.questions]);
  const trimmed = query.trim();
  const terms = words(trimmed);
  const matches =
    trimmed && terms.length
      ? index
          .filter(
            ({ entry, tokens }) =>
              (filter === "All" || entry.kind === filter) &&
              terms.every((word) => tokens.some((token) => fuzzy(word, token))),
          )
          .sort(
            (a, b) =>
              Number(b.title.includes(normalize(trimmed))) -
              Number(a.title.includes(normalize(trimmed))),
          )
          .slice(0, 32)
          .map(({ entry }) => entry)
      : [];
  const grouped = [...new Set(matches.map((entry) => entry.kind))].flatMap(
    (kind) => matches.filter((entry) => entry.kind === kind),
  );
  function select(entry: Entry) {
    try {
      localStorage.setItem(
        "search-recent",
        JSON.stringify(
          [trimmed, ...recent.filter((value) => value !== trimmed)].slice(0, 6),
        ),
      );
    } catch {
      /* Search remains available without storage. */
    }
    close();
    navigate(entry.to);
  }
  return (
    <div
      className="stack"
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          if (!grouped.length) return;
          event.preventDefault();
          setActive(
            (active + (event.key === "ArrowDown" ? 1 : -1) + grouped.length) %
              grouped.length,
          );
        } else if (
          event.key === "Enter" &&
          event.target instanceof HTMLInputElement &&
          grouped[active]
        ) {
          event.preventDefault();
          select(grouped[active]);
        }
      }}
    >
      <input
        autoFocus
        aria-label="Search lessons, steps and more"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={grouped.length > 0}
        aria-controls={id}
        aria-activedescendant={grouped[active] ? id + "-" + active : undefined}
        placeholder="Search lessons, steps and more"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value.slice(0, 160));
          setActive(0);
        }}
      />
      <div className="bar filters">
        {filters.map((item) => (
          <button
            type="button"
            className="button"
            key={item}
            aria-pressed={item === filter}
            onClick={() => {
              setFilter(item);
              setActive(0);
            }}
          >
            {item}
          </button>
        ))}
      </div>
      {!trimmed && recent.length > 0 && (
        <div>
          Recent searches{" "}
          {recent.map((value) => (
            <button
              type="button"
              className="button"
              key={value}
              onClick={() => {
                setQuery(value);
                setActive(0);
              }}
            >
              {value}
            </button>
          ))}
        </div>
      )}
      {trimmed && !grouped.length && <p role="status">No matches.</p>}
      <div role="listbox" aria-label="Search results" id={id}>
        {grouped.map((entry, i) => {
          const Icon = icons[entry.kind];
          return (
            <div key={entry.to + ":" + i}>
              {grouped[i - 1]?.kind !== entry.kind && <h3>{entry.kind}</h3>}
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                id={id + "-" + i}
                className="button search-result"
                onClick={() => select(entry)}
              >
                <Icon size={16} />{" "}
                <span>
                  <Highlight value={entry.title} query={trimmed} />
                </span>
                {entry.pro && !canRead(role, true) && (
                  <Lock size={14} aria-label="Locked" />
                )}
                {entry.pro !== undefined && (
                  <small className={entry.pro ? "badge pro" : "badge free"}>
                    {entry.pro ? "Creator Tier" : "FREE"}
                  </small>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
