import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleHelp } from "lucide-react";
import { Button, Card, Heading, Status } from "../../components/ui";
import { appConfig } from "../../app.config";
import { deviceStorage } from "../../lib/device-storage";
import { resizePhoto } from "../admin/local-data";
import { openExternal } from "../pro/platform";
import { articles, destinations } from "./articles";
import {
  compose,
  createTicket,
  diagnosticText,
  handoff,
  listTickets,
  nativeSupport,
  safeWebsite,
  useSupportConfig,
  validEmail,
  type DeviceInfo,
  type Ticket,
} from "./service";
import { useTour } from "./tour";
import { replayGuide } from "./first-guide";

export function HelpLink({ article }: { article: string }) {
  return (
    <Link
      className="button quiet"
      aria-label="Help with this screen"
      to={"/help/faq?article=" + encodeURIComponent(article)}
    >
      <CircleHelp size={18} aria-hidden />
    </Link>
  );
}
export function Diagnostics() {
  const query = useQuery({
    queryKey: ["device-diagnostics"],
    networkMode: "always",
    retry: false,
    queryFn: () =>
      nativeSupport<{
        details: DeviceInfo;
        path: string;
        method: string;
        databaseOk: boolean;
      }>("diagnostics"),
  });
  return (
    <Card className="stack">
      <h2>Diagnostics</h2>
      {query.data ? (
        <dl>
          <dt>Data folder</dt>
          <dd className="help-break">{query.data.path}</dd>
          <dt>Session storage</dt>
          <dd>{query.data.method}</dd>
          <dt>Database</dt>
          <dd>{query.data.databaseOk ? "OK" : "Needs attention"}</dd>
          <dt>App version</dt>
          <dd>{query.data.details.version}</dd>
          <dt>Operating system</dt>
          <dd>{query.data.details.os}</dd>
        </dl>
      ) : (
        <p>
          {query.isPending
            ? "Checking the device…"
            : "Native diagnostics are available in the installed app."}
        </p>
      )}
      <Button onClick={() => void query.refetch()}>Refresh diagnostics</Button>
    </Card>
  );
}
const checklist = [
  ["Choose a beginner path", "/paths"],
  [
    "Open a lesson and try a knowledge check",
    "/lesson/unity-2d-starter-path-1",
  ],
  ["Look up a term", "/glossary"],
  ["Run a Code Lab exercise", "/code-lab?track=web"],
  ["Check your rewards", "/rewards"],
] as const;
function GettingStarted() {
  const start = useTour((state) => state.set);
  const [completed, setCompleted] = useState<number[]>([]);
  useEffect(() => {
    let active = true;
    void Promise.resolve(deviceStorage.getItem("help-checklist"))
      .then((value) => {
        if (active && value) setCompleted(JSON.parse(value) as number[]);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  function toggle(index: number) {
    const next = completed.includes(index)
      ? completed.filter((item) => item !== index)
      : [...completed, index];
    setCompleted(next);
    void deviceStorage.setItem("help-checklist", JSON.stringify(next));
  }
  return (
    <Card className="stack">
      <h2>First 10 minutes</h2>
      <div className="bar">
        <Button variant="primary" onClick={() => start(0)}>
          Start guided tour
        </Button>
        <Button onClick={replayGuide}>Replay the guide</Button>
        <span>
          {completed.length} of {checklist.length} complete
        </span>
      </div>
      {checklist.map(([label, to], i) => (
        <div className="bar" key={label}>
          <input
            aria-label={label + " completed"}
            checked={completed.includes(i)}
            type="checkbox"
            onChange={() => toggle(i)}
          />
          <Link to={to}>{label}</Link>
        </div>
      ))}
    </Card>
  );
}
function FAQ() {
  const [params] = useSearchParams();
  const id = params.get("article");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const available = useSupportConfig().data?.articles ?? articles;
  const categories = [...new Set(available.map((article) => article.category))];
  const selected = available.find((article) => article.id === id);
  const filtered = available.filter(
    (article) =>
      (!category || article.category === category) &&
      [article.title, article.body, article.category]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <div className="stack">
      {selected && (
        <Card>
          <p>{selected.category}</p>
          <h2>{selected.title}</h2>
          <p>{selected.body}</p>
        </Card>
      )}
      <Card className="stack">
        <label className="field">
          Search help articles
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="field">
          Category
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((group) => (
              <option key={group}>{group}</option>
            ))}
          </select>
        </label>
        {filtered.length === 0 ? (
          <Status>No articles match your search.</Status>
        ) : (
          filtered.map((article) => (
            <details key={article.id}>
              <summary>{article.title}</summary>
              <p>{article.body}</p>
            </details>
          ))
        )}
      </Card>
    </div>
  );
}
function Shortcuts() {
  return (
    <Card className="stack">
      <h2>Keyboard shortcuts</h2>
      <dl>
        <dt>
          <kbd>F1</kbd>
        </dt>
        <dd>Open Help &amp; Support.</dd>
        <dt>
          <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd>
        </dt>
        <dd>Move between controls.</dd>
        <dt>
          <kbd>↑</kbd> / <kbd>↓</kbd>
        </dt>
        <dd>Move between links in an open sidebar menu.</dd>
        <dt>
          <kbd>Enter</kbd>
        </dt>
        <dd>Follow a focused link or activate a button.</dd>
        <dt>
          <kbd>Esc</kbd>
        </dt>
        <dd>Close a sidebar flyout or exit the guided tour.</dd>
        <dt>
          <kbd>Ctrl</kbd> + <kbd>F</kbd>
        </dt>
        <dd>Find text inside the focused Code Lab editor.</dd>
        <dt>
          <kbd>Ctrl</kbd> + <kbd>Z</kbd>
        </dt>
        <dd>Undo an edit in the focused Code Lab editor.</dd>
        <dt>
          <kbd>Tab</kbd> then <kbd>Enter</kbd>
        </dt>
        <dd>At the start of a page, activate Skip to content.</dd>
      </dl>
    </Card>
  );
}
function TicketForm({ bug }: { bug: boolean }) {
  const cache = useQueryClient();
  const config = useSupportConfig().data ?? {};
  const [params] = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const task = bug ? params.get("task")?.slice(0, 120) : undefined;
  const [topic, setTopic] = useState(
    task ? "Mistake in learning content" : bug ? "Bug report" : "",
  );
  const [message, setMessage] = useState(task ? "Task: " + task + "\n\n" : "");
  const [image, setImage] = useState("");
  const [diagnostics, setDiagnostics] = useState<string>();
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activeTicket, setActiveTicket] = useState<Ticket>();
  const current = useRef(0);
  const tickets = useQuery({
    queryKey: ["support-mine"],
    queryFn: () => listTickets(),
    networkMode: "always",
  });
  useEffect(() => {
    if (!bug) return;
    let mounted = true;
    void diagnosticText(appConfig.version).then(
      (text) => {
        if (mounted) setDiagnostics(text);
      },
      () => {
        if (mounted) setDiagnostics("App version: " + appConfig.version);
      },
    );
    return () => {
      mounted = false;
    };
  }, [bug]);
  async function save(event: FormEvent) {
    event.preventDefault();
    setProblem(false);
    setNotice("");
    if (
      !name.trim() ||
      !validEmail(email.trim()) ||
      !topic.trim() ||
      !message.trim()
    ) {
      setProblem(true);
      setNotice("Enter a name, valid email address, topic, and message.");
      return;
    }
    setBusy(true);
    try {
      const ticket = await createTicket({
        name: name.trim(),
        email: email.trim(),
        topic: topic.trim(),
        message: message.trim(),
        screenshot: image || undefined,
        diagnostics: bug ? diagnostics : undefined,
      });
      setActiveTicket(ticket);
      setMessage("");
      setImage("");
      await cache.invalidateQueries({ queryKey: ["support-mine"] });
      setNotice("Your ticket was saved on this device.");
    } catch (error) {
      setProblem(true);
      setNotice(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  async function run(work: () => Promise<void>) {
    setProblem(false);
    setNotice("");
    try {
      await work();
    } catch (error) {
      setProblem(true);
      setNotice(error instanceof Error ? error.message : String(error));
    }
  }
  async function send(kind: "email" | "web") {
    if (!activeTicket) return;
    const website = safeWebsite(config.website);
    const mail = config.email?.trim() ?? "";
    const url =
      kind === "web"
        ? website
        : validEmail(mail)
          ? "mailto:" +
            mail +
            "?subject=" +
            encodeURIComponent(
              activeTicket.id + " · " + activeTicket.payload.topic,
            ) +
            "&body=" +
            encodeURIComponent(compose(activeTicket))
          : "";
    if (!url)
      throw Error("A local administrator can configure that support channel.");
    await openExternal(url);
    await handoff(activeTicket.id);
    setActiveTicket({ ...activeTicket, status: "Opened support channel" });
    await cache.invalidateQueries({ queryKey: ["support-mine"] });
    setNotice("Support channel opened. Submit the message there to send it.");
  }
  const community = safeWebsite(config.community);
  return (
    <div className="stack">
      <Card className="stack">
        <form className="stack" onSubmit={(event) => void save(event)}>
          <div className="split">
            <label className="field">
              Name
              <input
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="field">
              Email
              <input
                required
                type="email"
                maxLength={200}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
          </div>
          <label className="field">
            Topic
            <input
              required
              maxLength={140}
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
            />
          </label>
          <label className="field">
            {bug ? "Describe the problem" : "Message"}
            <textarea
              required
              maxLength={5000}
              rows={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </label>
          <label className="field">
            Screenshot (optional)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                const selection = ++current.current;
                if (file)
                  void run(async () => {
                    const preview = await resizePhoto(file, "1200×900");
                    if (selection === current.current) setImage(preview);
                  });
              }}
            />
          </label>
          {image && (
            <div className="stack">
              <img
                className="help-image"
                src={image}
                alt="Screenshot preview"
              />
              <Button
                type="button"
                onClick={() => {
                  current.current++;
                  setImage("");
                }}
              >
                Remove screenshot
              </Button>
            </div>
          )}
          {bug && (
            <label className="field">
              Review the device details that will be included
              <textarea
                readOnly
                rows={6}
                value={diagnostics ?? "Collecting device details…"}
              />
            </label>
          )}
          <Button
            variant="primary"
            disabled={busy || (bug && diagnostics === undefined)}
          >
            Save ticket
          </Button>
        </form>
        {notice && <Status error={problem}>{notice}</Status>}
      </Card>
      {activeTicket && (
        <Card className="stack">
          <h2>Ticket {activeTicket.id}</h2>
          <p>Status · {activeTicket.status}</p>
          <label className="field">
            Review message
            <textarea readOnly rows={7} value={compose(activeTicket)} />
          </label>
          {activeTicket.payload.screenshot && (
            <a
              href={activeTicket.payload.screenshot}
              download="support-screenshot.webp"
            >
              Save screenshot to attach
            </a>
          )}
          <div className="actions">
            <Button
              onClick={() =>
                void run(async () => {
                  await navigator.clipboard.writeText(compose(activeTicket));
                  setNotice("Message copied.");
                })
              }
            >
              Copy message
            </Button>
            {validEmail(config.email ?? "") && (
              <Button onClick={() => void run(() => send("email"))}>
                Open email app
              </Button>
            )}
            {safeWebsite(config.website) && (
              <Button onClick={() => void run(() => send("web"))}>
                Open support website
              </Button>
            )}
          </div>
          {!validEmail(config.email ?? "") && !safeWebsite(config.website) && (
            <p>
              Copy the message to share it. A local administrator can configure
              an email or website.
            </p>
          )}
          {notice && <Status error={problem}>{notice}</Status>}
        </Card>
      )}
      {community && (
        <Card>
          <Button onClick={() => void run(() => openExternal(community))}>
            Open community
          </Button>
        </Card>
      )}
      {Boolean(tickets.data?.length) && (
        <Card className="stack">
          <h2>Saved tickets</h2>
          {tickets.data?.map((ticket) => (
            <div key={ticket.id} className="row">
              <Button variant="quiet" onClick={() => setActiveTicket(ticket)}>
                {ticket.payload.topic} · {ticket.id}
              </Button>
              <span>{ticket.status}</span>
              {ticket.answer && <p>{ticket.answer}</p>}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
export function HelpScreen() {
  const path = useLocation().pathname;
  const title =
    destinations.find(([, url]) => url === path)?.[0] ?? "Getting Started";
  return (
    <div className="stack help-page">
      <Heading title="Help & Support" subtitle={title} />
      <nav className="bar help-nav" aria-label="Help topics">
        {destinations.map(([label, to]) => (
          <Link
            key={to}
            className={"button " + (path === to ? "primary" : "")}
            aria-current={path === to ? "page" : undefined}
            to={to}
          >
            {label}
          </Link>
        ))}
      </nav>
      {path === "/help/faq" ? (
        <FAQ />
      ) : path === "/help/contact" ? (
        <TicketForm key="contact" bug={false} />
      ) : path === "/help/bug" ? (
        <TicketForm key="bug" bug />
      ) : path === "/help/shortcuts" ? (
        <Shortcuts />
      ) : path === "/help/about" ? (
        <Diagnostics />
      ) : (
        <GettingStarted />
      )}
    </div>
  );
}
