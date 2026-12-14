import { useState, useSyncExternalStore } from "react";
import { ListOrdered, MapPin, Target } from "lucide-react";
import { Button } from "../../components/ui";
import { guideKey } from "../help/first-guide";
import collider from "./collider.engines.json";
import colliderBrief from "./collider.brief.json";
import sprite from "./sprite.instructions.json";
import { EditorPhoto } from "../admin/editor-fields";
import type { EngineGuide, InstructionBrief } from "./model";
import { InstructionChecklist } from "./instruction-checklist";
export { colliderBrief };

export function TaskBrief({
  brief,
  glossary = false,
  id,
}: {
  brief: InstructionBrief;
  glossary?: boolean;
  id?: string;
}) {
  return (
    <section className="stack">
      <h3
        className="instruction-heading"
        id={id}
        tabIndex={id ? -1 : undefined}
      >
        <Target size={17} aria-hidden /> ①{" "}
        {glossary ? "WHAT IT IS" : "WHAT TO DO"}
      </h3>
      <p>{brief.description}</p>
      <h3>Setup</h3>
      <ul>
        {brief.setup.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <h3>Steps</h3>
      <ol>
        {brief.steps.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
    </section>
  );
}

const engines = ["visual", "unity", "unreal", "godot"];
const names = ["Our Visual Editor", "Unity", "Unreal", "Godot"];
const imageKey = (engine: string) => engine + "_step_image";
const preferenceKey = "gamedev:engine-guide";
const preferenceEvent = "gamedev:engine-guide:change";
let currentEngine: string | undefined;

function readPreferredEngine() {
  if (currentEngine) return currentEngine;
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved && engines.includes(saved)) return saved;
    return (
      engines[JSON.parse(localStorage.getItem(guideKey) ?? "{}").engine] ??
      "visual"
    );
  } catch {
    return "visual";
  }
}
function subscribePreferredEngine(listener: () => void) {
  const syncStorage = (event: StorageEvent) => {
    if (event.key === preferenceKey || event.key === null) {
      currentEngine = undefined;
      listener();
    }
  };
  window.addEventListener(preferenceEvent, listener);
  window.addEventListener("storage", syncStorage);
  return () => {
    window.removeEventListener(preferenceEvent, listener);
    window.removeEventListener("storage", syncStorage);
  };
}
export function usePreferredEngine() {
  return useSyncExternalStore(
    subscribePreferredEngine,
    readPreferredEngine,
    () => "visual",
  );
}
function setPreferredEngine(engine: string) {
  currentEngine = engine;
  try {
    localStorage.setItem(preferenceKey, engine);
  } catch {
    /* Keep the current session's selection. */
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

export function colliderGuide(id: string): EngineGuide[] | undefined {
  return id === "collider" ? collider : undefined;
}

const bundledTerms: Record<
  string,
  { brief: InstructionBrief; engines: EngineGuide[] }
> = {
  collider: { brief: colliderBrief.glossary, engines: collider },
  sprite,
};
export const termInstructions = (id: string) => bundledTerms[id];

export function engineSearch(guides?: EngineGuide[]) {
  return (
    guides
      ?.map(({ where, panel }) => where.join(" ") + " " + panel)
      .join(" ") ?? ""
  );
}

export function EngineInstructions({
  guides,
  target,
  title = "How to do it in each engine",
  glossary = false,
  task,
  anchorPrefix,
}: {
  guides: EngineGuide[];
  target?: { scope: "lessons" | "glossary"; item: string; field: string };
  title?: string;
  glossary?: boolean;
  task?: string;
  anchorPrefix?: string;
}) {
  const choice = usePreferredEngine();
  const [message, setMessage] = useState("");
  const guide = guides.find((item) => item.engine === choice) ?? guides[0];
  if (!guide) return null;
  return (
    <details className="card stack engine-guide">
      <summary>{title}</summary>
      <h3
        className="instruction-heading"
        id={anchorPrefix && anchorPrefix + "-where"}
        tabIndex={anchorPrefix ? -1 : undefined}
      >
        <MapPin size={17} aria-hidden /> ② WHERE TO FIND IT
      </h3>
      <div className="engine-guide-options" aria-label="Engine">
        {guides.map(({ engine }) => (
          <Button
            key={engine}
            aria-pressed={guide.engine === engine}
            onClick={() => {
              setPreferredEngine(engine);
              setMessage("");
            }}
          >
            {names[engines.indexOf(engine)] ?? engine}
          </Button>
        ))}
      </div>
      <p>
        <strong>{guide.version}</strong>
        {!guide.verified && " · ⚠ Check in your version"}
      </p>
      <ol className="instruction-breadcrumbs" aria-label="Engine location">
        {guide.where.map((location, index) => (
          <li key={location}>
            {index > 0 && <span aria-hidden>▸ </span>}
            <span className="tag">{location}</span>
          </li>
        ))}
      </ol>
      <p>{guide.panel}</p>
      <h3
        className="instruction-heading"
        id={anchorPrefix && anchorPrefix + "-how"}
        tabIndex={anchorPrefix ? -1 : undefined}
      >
        <ListOrdered size={17} aria-hidden /> ③{" "}
        {glossary ? "HOW TO USE IT" : "HOW TO DO IT"}
      </h3>
      {task ? (
        <InstructionChecklist
          task={task + ":" + guide.engine}
          steps={guide.steps}
        />
      ) : (
        <ol>
          {guide.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
      {guide.code && (
        <>
          <pre>
            <code>{guide.code.text}</code>
          </pre>
          <Button
            onClick={() =>
              void navigator.clipboard.writeText(guide.code?.text ?? "").then(
                () => setMessage("Code copied."),
                () => setMessage("Clipboard unavailable."),
              )
            }
          >
            Copy engine example
          </Button>
          <span role="status">{message}</span>
        </>
      )}
      {target && (
        <EditorPhoto
          target={{
            ...target,
            field: target.field + "/" + guides.indexOf(guide) + "/image",
          }}
          name={imageKey(guide.engine)}
          size="1000×560"
          src={guide.image ?? ""}
        />
      )}
      <p>
        <strong>Check it worked</strong> {guide.check}
      </p>
      <h4>Common mistakes</h4>
      <ul>
        {guide.mistakes.map((mistake) => (
          <li key={mistake}>{mistake}</li>
        ))}
      </ul>
      {guide.docs && (
        <a href={guide.docs} target="_blank" rel="noreferrer">
          Official documentation
        </a>
      )}
    </details>
  );
}
