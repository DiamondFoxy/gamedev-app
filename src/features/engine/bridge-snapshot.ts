import { appConfig } from "../../app.config";
import contentIndex from "../../../content/learning/index.json";
import type { StructuredItem } from "../learning/structured";

/** Engines whose plugins read the bridge. */
export const pluginEngines = ["unity", "unreal"] as const;
export type PluginEngine = (typeof pluginEngines)[number];

/** Mirrors the stored result of one learning item (see structured-content). */
export interface BridgeResult {
  checked: Partial<Record<string, number[]>>;
  done?: boolean;
  passed?: boolean;
}
const index = contentIndex as { id: string; kind: string }[];

/** The flat per-engine view a plugin renders without nested lookups. */
export function engineTask(
  item: StructuredItem,
  engine: PluginEngine,
  result?: BridgeResult,
) {
  const where = item.where[engine];
  const how = item.how[engine];
  const ticked = new Set(result?.checked[engine] ?? []);
  return {
    id: item.id,
    kind: item.kind,
    title: item.title,
    goal: item.what.goal,
    why: item.what.why,
    result: item.what.result,
    available: where?.available ?? false,
    name: where?.name ?? "",
    panel: where?.panel ?? "",
    trails: (where?.breadcrumb ?? []).map((trail) => trail.join(" ▸ ")),
    note: where?.notes ?? "",
    unverified: where ? !where.verified : false,
    steps: (how?.steps ?? []).map((step, index) => ({
      index,
      text: step.action,
      location: step.where,
      code: step.code?.text ?? "",
      see: step.see ?? "",
      checked: ticked.has(index),
    })),
    check: how?.check ?? "",
    mistakes: how?.mistakes ?? [],
    done: Boolean(result?.done || result?.passed),
    passed: Boolean(result?.passed),
  };
}

export function bridgeSnapshot(input: {
  name: string;
  plan: string;
  allowed: boolean;
  level: number;
  xp: number;
  gems: number;
  results: Record<string, BridgeResult>;
  item?: StructuredItem;
}) {
  const passed = (kind: "tasks" | "glossary") =>
    index.filter(
      (entry) =>
        (kind === "glossary") === (entry.kind === "glossary") &&
        input.results[entry.id]?.passed,
    ).length;
  const total = (kind: "tasks" | "glossary") =>
    index.filter(
      (entry) => (kind === "glossary") === (entry.kind === "glossary"),
    ).length;
  const result = input.item ? input.results[input.item.id] : undefined;
  return {
    app: { name: "Game Dev Learning", version: appConfig.version },
    learner: {
      name: input.name,
      plan: input.plan,
      allowed: input.allowed,
      level: input.level,
      xp: input.xp,
      gems: input.gems,
    },
    progress: {
      tasksPassed: passed("tasks"),
      tasksTotal: total("tasks"),
      termsLearned: passed("glossary"),
      termsTotal: total("glossary"),
    },
    tasks:
      input.allowed && input.item
        ? Object.fromEntries(
            pluginEngines.map((engine) => [
              engine,
              engineTask(input.item!, engine, result),
            ]),
          )
        : {},
  };
}
