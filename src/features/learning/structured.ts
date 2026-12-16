/**
 * One structure for every Tutorial task, Chapter step and Glossary term:
 * ① what · ② where · ③ how · ④ questions. Items are stored as one JSON file
 * each under content/learning/<kind>/<id>.json and can be replaced by
 * admin edits or by the public content feed.
 */
export const engineIds = ["visual", "unity", "unreal", "godot"] as const;
export type EngineId = (typeof engineIds)[number];
export const engineNames: Record<EngineId, string> = {
  visual: "Our Visual Editor",
  unity: "Unity 6 LTS",
  unreal: "Unreal 5.4+",
  godot: "Godot 4.3+",
};
export const engineShort: Record<EngineId, string> = {
  visual: "our editor",
  unity: "Unity",
  unreal: "Unreal",
  godot: "Godot",
};
export type ItemKind = "tutorial" | "chapter" | "glossary";
export const kindFolders: Record<ItemKind, string> = {
  tutorial: "tutorials",
  chapter: "chapters",
  glossary: "glossary",
};

export interface Snippet {
  /** csharp (Unity), blueprint / cpp (Unreal), gdscript (Godot), nodes (our editor) */
  lang: "csharp" | "cpp" | "blueprint" | "gdscript" | "nodes" | "text";
  text: string;
}
export interface What {
  /** Tutorials and chapters: one-sentence goal. Glossary: the definition. */
  goal: string;
  why: string;
  /** What the learner has at the end (tutorials, chapters). */
  result: string;
  image: string;
  difficulty: string;
  minutes: number;
  reward: { xp: number; gems: number };
  prerequisites: string[];
}
export interface WhereEntry {
  /** False when the engine has no direct equivalent; notes give the closest alternative. */
  available: boolean;
  /** The name the engine uses, e.g. "Box Collider 2D". */
  name: string;
  /** One or more location trails shown as chips, joined by "then". */
  breadcrumb: string[][];
  panel: string;
  image: string;
  /** Boxes drawn over a real screenshot: [left, top, width, height] in %. */
  highlight?: { label: string; box: number[] }[];
  notes: string;
  verified: boolean;
  docs?: string;
}
/** A step photo with numbered highlights; caption line N explains badge N. */
export interface StepPhoto {
  image: string;
  caption: string[];
}
export interface StepVideo {
  src: string;
  poster?: string;
  caption: string;
}
export interface HowStep {
  action: string;
  where: string;
  image?: string;
  caption?: string[];
  /** Further photos for the same step, shown after the main one. */
  more?: StepPhoto[];
  /** Panels outlined over a real engine screenshot (see WhereEntry). */
  highlight?: { label: string; box: number[] }[];
  code?: Snippet;
  /** "✓ You should now see…" after key steps. */
  see?: string;
}
export interface Mistake {
  problem: string;
  fix: string;
}
export interface HowEntry {
  steps: HowStep[];
  code?: Snippet;
  /** A short clip of the finished result, shown after the steps. */
  video?: StepVideo;
  check: string;
  mistakes: Mistake[];
}
export type QuestionType =
  "choice" | "truefalse" | "location" | "order" | "spot";
export interface Question {
  type: QuestionType;
  prompt: string;
  /** For "order", options are listed in the correct order and shuffled for display. */
  options: string[];
  correct: number;
  explanation: string;
  /** 1-based step to review when the answer is wrong (0 = section ②). */
  review: number;
  code?: string;
}
export interface Practice {
  label: string;
  to: string;
}
export interface StructuredItem {
  id: string;
  kind: ItemKind;
  title: string;
  /** Owning lesson or course, used for "Next task". */
  parent: string;
  order: number;
  what: What;
  where: Record<EngineId, WhereEntry>;
  how: Record<EngineId, HowEntry>;
  questions: Question[];
  practice?: Practice;
  /** Glossary: ids of tutorials and chapters that use the term. */
  links: string[];
}

export const requiredQuestions = (kind: ItemKind) =>
  kind === "glossary" ? 2 : 3;
export const passMark = 0.7;
/** Correct answers needed: 70% rounded (2 of 3); short sets need every answer. */
export const requiredCorrect = (total: number) =>
  total <= 2 ? total : Math.round(total * passMark);
export const passed = (correct: number, total: number) =>
  total > 0 && correct >= requiredCorrect(total);

/** Returns the list of problems that make an item incomplete. */
export function itemProblems(item: StructuredItem): string[] {
  const problems: string[] = [];
  const text = (value: unknown) =>
    typeof value === "string" && value.trim().length > 0;
  if (!text(item.what?.goal)) problems.push("① missing goal/definition");
  if (!text(item.what?.why)) problems.push("① missing why it matters");
  if (item.kind !== "glossary" && !text(item.what?.result))
    problems.push("① missing result");
  for (const engine of engineIds) {
    const where = item.where?.[engine];
    const how = item.how?.[engine];
    if (!where) {
      problems.push(`② missing ${engine} tab`);
      continue;
    }
    if (!where.available && !text(where.notes))
      problems.push(`② ${engine} is unavailable without a note`);
    if (
      !where.breadcrumb?.length ||
      where.breadcrumb.some((trail) => !trail.length || !trail.every(text))
    )
      problems.push(`② ${engine} has no location breadcrumb`);
    if (!text(where.panel)) problems.push(`② ${engine} has no panel name`);
    if (!how) {
      problems.push(`③ missing ${engine} tab`);
      continue;
    }
    const steps = how.steps ?? [];
    const range = item.kind === "glossary" ? [3, 5] : [2, 12];
    if (steps.length < range[0] || steps.length > range[1])
      problems.push(`③ ${engine} needs ${range[0]}–${range[1]} steps`);
    if (steps.some((step) => !text(step.action) || !text(step.where)))
      problems.push(`③ ${engine} step without action or location`);
    if (!text(how.check)) problems.push(`③ ${engine} has no check`);
    if (!how.mistakes?.length) problems.push(`③ ${engine} has no mistakes`);
  }
  const questions = item.questions ?? [];
  if (questions.length !== requiredQuestions(item.kind))
    problems.push(`④ needs ${requiredQuestions(item.kind)} questions`);
  if (!questions.some((question) => question.type === "location"))
    problems.push("④ needs a location question");
  for (const question of questions) {
    if (
      !text(question.prompt) ||
      question.options.length < 2 ||
      question.correct < 0 ||
      question.correct >= question.options.length ||
      !text(question.explanation)
    )
      problems.push("④ malformed question: " + question.prompt);
  }
  return problems;
}

/** Deterministic shuffle so "put the steps in order" looks the same on every render. */
export function shuffled<T>(values: T[], seed: string): T[] {
  let hash = 2166136261;
  for (const char of seed)
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507) >>> 0;
    const swap = hash % (index + 1);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  if (
    result.length > 1 &&
    result.every((value, index) => value === values[index])
  )
    result.push(result.shift() as T);
  return result;
}

function setPath(
  target: Record<string, unknown>,
  path: string[],
  value: unknown,
) {
  let node: Record<string, unknown> = target;
  for (const part of path.slice(0, -1)) {
    const next = node[part];
    node[part] =
      next && typeof next === "object"
        ? Array.isArray(next)
          ? [...next]
          : { ...(next as object) }
        : {};
    node = node[part] as Record<string, unknown>;
  }
  node[path[path.length - 1]] = value;
}
/**
 * Applies an override from Admin → Content or the public content feed.
 * `item` replaces the whole item; any other key is a path such as
 * "where/unity/image" written by a photo slot.
 */
export function applyOverride(
  base: StructuredItem,
  override: Record<string, unknown> | undefined,
): StructuredItem {
  if (!override) return base;
  const replaced = override.item as StructuredItem | undefined;
  const result = structuredClone(
    replaced && replaced.id === base.id ? keepPictures(replaced, base) : base,
  ) as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(override))
    if (
      key !== "item" &&
      value !== undefined &&
      !(value === "" && /\/(image|video)$/.test(key))
    )
      setPath(result, key.split("/"), value);
  return result as unknown as StructuredItem;
}

/**
 * A replacement item (from the public content feed or an older admin edit)
 * keeps the built-in pictures wherever it has none of its own, so an empty
 * picture field never hides a photo the app ships with.
 */
export function keepPictures(
  replaced: StructuredItem,
  base: StructuredItem,
): StructuredItem {
  const item = structuredClone(replaced);
  if (!item.what?.image && base.what?.image)
    item.what = { ...item.what, image: base.what.image };
  for (const engine of engineIds) {
    const where = item.where?.[engine];
    const builtIn = base.where?.[engine];
    if (where && builtIn && !where.image && builtIn.image) {
      where.image = builtIn.image;
      if (builtIn.highlight) where.highlight = builtIn.highlight;
    }
    const how = item.how?.[engine];
    const baseHow = base.how?.[engine];
    if (!how || !baseHow) continue;
    if (!how.video && baseHow.video) how.video = baseHow.video;
    how.steps?.forEach((step, index) => {
      const original = baseHow.steps?.[index];
      if (!step.image && original?.image && original.where === step.where) {
        step.image = original.image;
        if (original.caption) step.caption = original.caption;
        if (original.more) step.more = original.more;
        if (original.highlight) step.highlight = original.highlight;
      }
    });
  }
  return item;
}
