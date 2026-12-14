import { useState } from "react";
import { Button } from "../../components/ui";
import { guideKey } from "../help/first-guide";
import collider from "./collider.engines.json";
import colliderBrief from "./collider.brief.json";
import sprite from "./sprite.instructions.json";
import { EditorPhoto } from "../admin/editor-fields";
import type { EngineGuide, InstructionBrief } from "./model";
export { colliderBrief };

export function TaskBrief({ brief }: { brief: InstructionBrief }) {
  return (
    <section className="stack">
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
}: {
  guides: EngineGuide[];
  target?: { scope: "lessons" | "glossary"; item: string; field: string };
  title?: string;
}) {
  const [choice, setChoice] = useState(() => {
    try {
      const saved = localStorage.getItem("gamedev:engine-guide");
      if (saved && engines.includes(saved)) return saved;
      return (
        engines[JSON.parse(localStorage.getItem(guideKey) ?? "{}").engine] ??
        "visual"
      );
    } catch {
      return "visual";
    }
  });
  const [message, setMessage] = useState("");
  const guide = guides.find((item) => item.engine === choice) ?? guides[0];
  if (!guide) return null;
  return (
    <details className="card stack engine-guide">
      <summary>{title}</summary>
      <div className="engine-guide-options" aria-label="Engine">
        {guides.map(({ engine }) => (
          <Button
            key={engine}
            aria-pressed={guide.engine === engine}
            onClick={() => {
              setChoice(engine);
              setMessage("");
              try {
                localStorage.setItem("gamedev:engine-guide", engine);
              } catch {
                /* Storage unavailable. */
              }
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
      <p>
        <strong>Where to find it</strong> {guide.where.join(" ▸ ")} ·{" "}
        {guide.panel}
      </p>
      <ol>
        {guide.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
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
