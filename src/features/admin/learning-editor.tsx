import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button, Card, Status } from "../../components/ui";
import { authNotice } from "../account/session";
import {
  engineIds,
  engineNames,
  itemProblems,
  type EngineId,
  type HowStep,
  type ItemKind,
  type Question,
  type QuestionType,
  type StructuredItem,
} from "../learning/structured";
import {
  learningIndex,
  useStructuredItem,
} from "../learning/structured-content";
import { InlinePhoto, useInlineEditor } from "./inline";

const kindLabel: Record<ItemKind, string> = {
  tutorial: "Tutorial tasks",
  chapter: "Chapter steps",
  glossary: "Glossary terms",
};
const questionTypes: QuestionType[] = [
  "choice",
  "truefalse",
  "location",
  "order",
  "spot",
];
const splitChips = (line: string) =>
  line
    .split(/\s*(?:▸|>)\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
const trailsText = (trails: string[][]) =>
  trails.map((trail) => trail.join(" ▸ ")).join("\n");
const parseTrails = (text: string) =>
  text
    .split("\n")
    .map(splitChips)
    .filter((trail) => trail.length);
const lines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

/**
 * Admin → Content: edit any Tutorial task, Chapter step or Glossary term
 * in the same four sections learners see, with one tab per engine.
 */
export function LearningEditor({ kinds }: { kinds: ItemKind[] }) {
  const editor = useInlineEditor();
  const entries = learningIndex.filter((entry) => kinds.includes(entry.kind));
  const [id, setId] = useState(entries[0]?.id ?? "");
  const [filter, setFilter] = useState("");
  const { item } = useStructuredItem(id);
  const [draft, setDraft] = useState<StructuredItem>();
  const [engine, setEngine] = useState<EngineId>("visual");
  const [section, setSection] = useState(0);
  useEffect(() => setDraft(item && structuredClone(item)), [item]);
  const problems = useMemo(() => (draft ? itemProblems(draft) : []), [draft]);
  if (!editor) return null;
  const shown = entries.filter((entry) =>
    (entry.title + " " + entry.id).toLowerCase().includes(filter.toLowerCase()),
  );
  function change(update: (item: StructuredItem) => void) {
    setDraft((current) => {
      if (!current) return current;
      const next = structuredClone(current);
      update(next);
      return next;
    });
  }
  const where = draft?.where[engine];
  const how = draft?.how[engine];
  const setStep = (index: number, patch: Partial<HowStep>) =>
    change((next) => {
      next.how[engine].steps[index] = {
        ...next.how[engine].steps[index],
        ...patch,
      };
    });
  const setQuestion = (index: number, patch: Partial<Question>) =>
    change((next) => {
      next.questions[index] = { ...next.questions[index], ...patch };
    });
  const engineTabs = (
    <div className="task-engines" role="group" aria-label="Engine to edit">
      {engineIds.map((value) => (
        <button
          type="button"
          key={value}
          className="task-pill"
          aria-pressed={engine === value}
          onClick={() => setEngine(value)}
        >
          {engineNames[value]}
        </button>
      ))}
    </div>
  );
  return (
    <Card className="stack learning-editor">
      <h2>Structured learning content</h2>
      <p className="muted small">
        Every {kinds.map((kind) => kindLabel[kind].toLowerCase()).join(", ")}{" "}
        item uses the same four sections. Save a draft here, then use Save
        Changes to publish it. Published content reaches learners through
        content updates.
      </p>
      <div className="row">
        <Field label="Find an item">
          <input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Search by title or ID"
          />
        </Field>
        <Field label="Item">
          <select
            value={id}
            onChange={(event) => {
              setId(event.target.value);
              setSection(0);
            }}
          >
            {kinds.map((kind) => (
              <optgroup key={kind} label={kindLabel[kind]}>
                {shown
                  .filter((entry) => entry.kind === kind)
                  .map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.title} ({entry.id})
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </Field>
      </div>
      {!draft ? (
        <div className="skeleton" aria-label="Loading item" />
      ) : (
        <>
          <Field label="Title">
            <input
              value={draft.title}
              onChange={(event) =>
                change((next) => {
                  next.title = event.target.value;
                })
              }
            />
          </Field>
          <div className="task-engines" role="group" aria-label="Section">
            {["① What", "② Where", "③ How", "④ Questions"].map(
              (label, index) => (
                <button
                  type="button"
                  key={label}
                  className="task-pill"
                  aria-pressed={section === index}
                  onClick={() => setSection(index)}
                >
                  {label}
                </button>
              ),
            )}
          </div>
          {section === 0 && (
            <div className="stack">
              <Field
                label={
                  draft.kind === "glossary"
                    ? "Definition"
                    : "Goal (one sentence)"
                }
              >
                <textarea
                  value={draft.what.goal}
                  onChange={(event) =>
                    change((next) => {
                      next.what.goal = event.target.value;
                    })
                  }
                />
              </Field>
              <Field label="Why it matters">
                <textarea
                  value={draft.what.why}
                  onChange={(event) =>
                    change((next) => {
                      next.what.why = event.target.value;
                    })
                  }
                />
              </Field>
              {draft.kind !== "glossary" && (
                <>
                  <Field label="End result">
                    <textarea
                      value={draft.what.result}
                      onChange={(event) =>
                        change((next) => {
                          next.what.result = event.target.value;
                        })
                      }
                    />
                  </Field>
                  <div className="row">
                    <Field label="Difficulty">
                      <input
                        value={draft.what.difficulty}
                        onChange={(event) =>
                          change((next) => {
                            next.what.difficulty = event.target.value;
                          })
                        }
                      />
                    </Field>
                    <Field label="Minutes">
                      <input
                        type="number"
                        min={1}
                        value={draft.what.minutes}
                        onChange={(event) =>
                          change((next) => {
                            next.what.minutes = Number(event.target.value);
                          })
                        }
                      />
                    </Field>
                    <Field label="XP">
                      <input
                        type="number"
                        min={0}
                        value={draft.what.reward.xp}
                        onChange={(event) =>
                          change((next) => {
                            next.what.reward.xp = Number(event.target.value);
                          })
                        }
                      />
                    </Field>
                    <Field label="Gems">
                      <input
                        type="number"
                        min={0}
                        value={draft.what.reward.gems}
                        onChange={(event) =>
                          change((next) => {
                            next.what.reward.gems = Number(event.target.value);
                          })
                        }
                      />
                    </Field>
                  </div>
                  <Field label="Prerequisites (comma separated)">
                    <input
                      value={draft.what.prerequisites.join(", ")}
                      onChange={(event) =>
                        change((next) => {
                          next.what.prerequisites = event.target.value
                            .split(",")
                            .map((part) => part.trim())
                            .filter(Boolean);
                        })
                      }
                    />
                  </Field>
                </>
              )}
              <InlinePhoto
                target={{
                  scope: "learning",
                  item: draft.id,
                  field: "what/image",
                }}
                size="1000×560"
              />
            </div>
          )}
          {section === 1 && where && (
            <div className="stack">
              {engineTabs}
              <label className="bar">
                <input
                  type="checkbox"
                  checked={where.available}
                  onChange={(event) =>
                    change((next) => {
                      next.where[engine].available = event.target.checked;
                    })
                  }
                />
                {engineNames[engine]} has this feature
              </label>
              <Field label="Name in this engine">
                <input
                  value={where.name}
                  onChange={(event) =>
                    change((next) => {
                      next.where[engine].name = event.target.value;
                    })
                  }
                />
              </Field>
              <Field label="Breadcrumbs (one trail per line, chips separated by ▸ or >)">
                <textarea
                  rows={3}
                  value={trailsText(where.breadcrumb)}
                  onChange={(event) =>
                    change((next) => {
                      next.where[engine].breadcrumb = parseTrails(
                        event.target.value,
                      );
                    })
                  }
                />
              </Field>
              <Field label="Panel name (highlighted in the screenshot)">
                <input
                  value={where.panel}
                  onChange={(event) =>
                    change((next) => {
                      next.where[engine].panel = event.target.value;
                    })
                  }
                />
              </Field>
              <Field
                label={
                  where.available
                    ? "Notes"
                    : "Not available: closest alternative (required)"
                }
              >
                <textarea
                  value={where.notes}
                  onChange={(event) =>
                    change((next) => {
                      next.where[engine].notes = event.target.value;
                    })
                  }
                />
              </Field>
              <Field label="Official documentation link">
                <input
                  type="url"
                  value={where.docs ?? ""}
                  onChange={(event) =>
                    change((next) => {
                      next.where[engine].docs = event.target.value || undefined;
                    })
                  }
                />
              </Field>
              <label className="bar">
                <input
                  type="checkbox"
                  checked={where.verified}
                  onChange={(event) =>
                    change((next) => {
                      next.where[engine].verified = event.target.checked;
                    })
                  }
                />
                Location checked against the official docs (otherwise learners
                see “⚠ Check in your version”)
              </label>
              <InlinePhoto
                target={{
                  scope: "learning",
                  item: draft.id,
                  field: "where/" + engine + "/image",
                }}
                size="1000×560"
              />
            </div>
          )}
          {section === 2 && how && (
            <div className="stack">
              {engineTabs}
              <ol className="stack">
                {how.steps.map((step, index) => (
                  <li key={index} className="stack">
                    <Field label={"Step " + (index + 1) + ": action"}>
                      <input
                        value={step.action}
                        onChange={(event) =>
                          setStep(index, { action: event.target.value })
                        }
                      />
                    </Field>
                    <Field label="Location (chips separated by ▸)">
                      <input
                        value={step.where}
                        onChange={(event) =>
                          setStep(index, {
                            where: splitChips(event.target.value).join(" ▸ "),
                          })
                        }
                      />
                    </Field>
                    <Field label="✓ You should now see… (optional)">
                      <input
                        value={step.see ?? ""}
                        onChange={(event) =>
                          setStep(index, {
                            see: event.target.value || undefined,
                          })
                        }
                      />
                    </Field>
                    <Field label="Code or nodes (optional)">
                      <textarea
                        value={step.code?.text ?? ""}
                        onChange={(event) =>
                          setStep(index, {
                            code: event.target.value
                              ? {
                                  lang:
                                    step.code?.lang ??
                                    (
                                      {
                                        visual: "nodes",
                                        unity: "csharp",
                                        unreal: "blueprint",
                                        godot: "gdscript",
                                      } as const
                                    )[engine],
                                  text: event.target.value,
                                }
                              : undefined,
                          })
                        }
                      />
                    </Field>
                    <div className="actions">
                      <InlinePhoto
                        target={{
                          scope: "learning",
                          item: draft.id,
                          field: "how/" + engine + "/steps/" + index + "/image",
                        }}
                        size="1000×560"
                      />
                      <Button
                        variant="quiet"
                        onClick={() =>
                          change((next) => {
                            next.how[engine].steps.splice(index, 1);
                          })
                        }
                      >
                        Remove step
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
              <Button
                onClick={() =>
                  change((next) => {
                    next.how[engine].steps.push({ action: "", where: "" });
                  })
                }
              >
                Add step
              </Button>
              <Field label="Check it worked">
                <input
                  value={how.check}
                  onChange={(event) =>
                    change((next) => {
                      next.how[engine].check = event.target.value;
                    })
                  }
                />
              </Field>
              <Field label="Common mistakes (one per line: problem → fix)">
                <textarea
                  rows={3}
                  value={how.mistakes
                    .map((mistake) => mistake.problem + " → " + mistake.fix)
                    .join("\n")}
                  onChange={(event) =>
                    change((next) => {
                      next.how[engine].mistakes = lines(event.target.value).map(
                        (line) => {
                          const [problem, ...fix] =
                            line.split(/\s*(?:→|->)\s*/);
                          return { problem, fix: fix.join(" → ") };
                        },
                      );
                    })
                  }
                />
              </Field>
            </div>
          )}
          {section === 3 && (
            <div className="stack">
              {draft.questions.map((question, index) => (
                <fieldset key={index} className="stack card">
                  <legend>Question {index + 1}</legend>
                  <div className="row">
                    <Field label="Type">
                      <select
                        value={question.type}
                        onChange={(event) =>
                          setQuestion(index, {
                            type: event.target.value as QuestionType,
                          })
                        }
                      >
                        {questionTypes.map((type) => (
                          <option key={type}>{type}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Correct option (1-based)">
                      <input
                        type="number"
                        min={1}
                        max={question.options.length}
                        value={question.correct + 1}
                        disabled={question.type === "order"}
                        onChange={(event) =>
                          setQuestion(index, {
                            correct: Number(event.target.value) - 1,
                          })
                        }
                      />
                    </Field>
                    <Field label="Review step (0 = section ②)">
                      <input
                        type="number"
                        min={0}
                        value={question.review}
                        onChange={(event) =>
                          setQuestion(index, {
                            review: Number(event.target.value),
                          })
                        }
                      />
                    </Field>
                  </div>
                  <Field label="Prompt">
                    <input
                      value={question.prompt}
                      onChange={(event) =>
                        setQuestion(index, { prompt: event.target.value })
                      }
                    />
                  </Field>
                  <Field
                    label={
                      question.type === "order"
                        ? "Steps in the correct order (one per line)"
                        : "Options (one per line)"
                    }
                  >
                    <textarea
                      rows={4}
                      value={question.options.join("\n")}
                      onChange={(event) =>
                        setQuestion(index, {
                          options: lines(event.target.value),
                        })
                      }
                    />
                  </Field>
                  <Field label="Explanation">
                    <textarea
                      value={question.explanation}
                      onChange={(event) =>
                        setQuestion(index, { explanation: event.target.value })
                      }
                    />
                  </Field>
                </fieldset>
              ))}
            </div>
          )}
          {problems.length > 0 ? (
            <Status error>
              Fix before saving: {problems.slice(0, 6).join(" · ")}
            </Status>
          ) : (
            <Status>All four sections are complete.</Status>
          )}
          <div className="actions">
            <Button onClick={() => setDraft(item && structuredClone(item))}>
              Discard changes
            </Button>
            <Button
              variant="primary"
              disabled={problems.length > 0}
              onClick={() =>
                void editor
                  .save(
                    { scope: "learning", item: draft.id, field: "item" },
                    draft,
                  )
                  .then(() =>
                    authNotice("Draft saved. Use Save Changes to publish."),
                  )
                  .catch((error) => authNotice(error.message))
              }
            >
              Save draft
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
