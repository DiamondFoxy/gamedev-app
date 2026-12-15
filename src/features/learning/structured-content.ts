import { useMemo, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { deviceStorage, registerProfileStore } from "../../lib/device-storage";
import { useContent } from "../admin/local-data";
import { useInlineEditor } from "../admin/inline";
import { guideKey } from "../help/first-guide";
import contentIndex from "../../../content/learning/index.json";
import {
  engineIds,
  type EngineId,
  type ItemKind,
  type StructuredItem,
} from "./structured";

export interface IndexEntry {
  id: string;
  kind: ItemKind;
  title: string;
  parent: string;
  order: number;
  search: string;
}
export const learningIndex = contentIndex as IndexEntry[];
const byId = new Map(learningIndex.map((entry) => [entry.id, entry]));
export const indexEntry = (id: string) => byId.get(id);

/** One lazy chunk per item, so the app only loads the task that is open. */
const loaders = Object.fromEntries(
  Object.entries(
    import.meta.glob<StructuredItem>("../../../content/learning/*/*.json", {
      import: "default",
    }),
  ).map(([path, load]) => [
    path.slice(path.lastIndexOf("/") + 1, -".json".length),
    load,
  ]),
);
export const hasStructuredItem = (id: string) => id in loaders;

/** Ids used by lessons, chapters and glossary terms. */
export const tutorialItemId = (lesson: string, step: number) =>
  lesson + "-s" + (step + 1);
export const chapterItemId = (course: string, index: number) =>
  course + "-" + (index + 1);
/** Route for any item id, used by "Next task" and glossary links. */
export function itemRoute(id: string) {
  const entry = byId.get(id);
  if (!entry) return "/";
  if (entry.kind === "glossary") return "/glossary/" + id;
  if (entry.kind === "chapter") {
    const [, course, step] = /^(.*)-(\d+)$/.exec(id) ?? [];
    return "/chapters/" + course + "/" + step;
  }
  const [, lesson, step] = /^(.*)-s(\d+)$/.exec(id) ?? [];
  return "/lesson/" + lesson + "?step=" + step;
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
    replaced && replaced.id === base.id ? replaced : base,
  ) as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(override))
    if (key !== "item" && value !== undefined)
      setPath(result, key.split("/"), value);
  return result as unknown as StructuredItem;
}

export function useLearningOverride(id: string) {
  const content = useContent().data?.content;
  const editor = useInlineEditor();
  const draft = editor?.preview ? editor.content.learning?.[id] : undefined;
  const saved = content?.learning?.[id];
  return useMemo(
    () =>
      saved || draft
        ? {
            ...(saved as Record<string, unknown>),
            ...(draft as Record<string, unknown>),
          }
        : undefined,
    [saved, draft],
  );
}

export function useStructuredItem(id: string | undefined) {
  const override = useLearningOverride(id ?? "");
  const query = useQuery({
    queryKey: ["structured-item", id],
    enabled: Boolean(id && loaders[id]),
    queryFn: () => loaders[id as string](),
    staleTime: Infinity,
    networkMode: "always",
  });
  const item = useMemo(
    () => (query.data ? applyOverride(query.data, override) : undefined),
    [query.data, override],
  );
  return { item, isPending: Boolean(id && loaders[id]) && query.isPending };
}
export const loadStructuredItem = (id: string) => loaders[id]?.();

/* Preferred engine: picked in onboarding, changed by any engine tab. */
const preferenceKey = "gamedev:engine-guide";
const preferenceEvent = "gamedev:engine-guide:change";
let currentEngine: EngineId | undefined;
function readPreferredEngine(): EngineId {
  if (currentEngine) return currentEngine;
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved && (engineIds as readonly string[]).includes(saved))
      return saved as EngineId;
    return (
      engineIds[JSON.parse(localStorage.getItem(guideKey) ?? "{}").engine] ??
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
    () => "visual" as EngineId,
  );
}
export function setPreferredEngine(engine: EngineId) {
  currentEngine = engine;
  try {
    localStorage.setItem(preferenceKey, engine);
  } catch {
    /* Keep the current session's selection. */
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

/* Per-user progress: ticked steps, "I've done it" and question results. */
export interface ItemResult {
  checked: Partial<Record<EngineId, number[]>>;
  done: boolean;
  attempts: number;
  passed: boolean;
  firstTry: boolean;
  best: number;
  total: number;
}
const emptyResult: ItemResult = {
  checked: {},
  done: false,
  attempts: 0,
  passed: false,
  firstTry: false,
  best: 0,
  total: 0,
};
type ResultStore = {
  items: Record<string, ItemResult>;
  update: (id: string, change: (result: ItemResult) => ItemResult) => void;
};
export const useLearningResults = create<ResultStore>()(
  persist(
    (set) => ({
      items: {},
      update: (id, change) =>
        set((state) => ({
          items: {
            ...state.items,
            [id]: change(state.items[id] ?? emptyResult),
          },
        })),
    }),
    {
      name: "learning-results",
      storage: createJSONStorage(() => deviceStorage),
      skipHydration: true,
    },
  ),
);
registerProfileStore(
  () => useLearningResults.setState(useLearningResults.getInitialState(), true),
  () => useLearningResults.persist.rehydrate(),
);
export const useItemResult = (id: string) =>
  useLearningResults((state) => state.items[id]) ?? emptyResult;
export function toggleStep(
  id: string,
  engine: EngineId,
  step: number,
  on: boolean,
) {
  useLearningResults.getState().update(id, (result) => {
    const current = result.checked[engine] ?? [];
    const next = on
      ? [...new Set([...current, step])].sort((a, b) => a - b)
      : current.filter((value) => value !== step);
    return { ...result, checked: { ...result.checked, [engine]: next } };
  });
}
export function markDone(id: string, engine: EngineId, steps: number) {
  useLearningResults.getState().update(id, (result) => ({
    ...result,
    done: true,
    checked: {
      ...result.checked,
      [engine]: Array.from({ length: steps }, (_, index) => index),
    },
  }));
}
/** Saves one graded attempt; returns whether it was the first try. */
export function recordAttempt(
  id: string,
  correct: number,
  total: number,
  pass: boolean,
) {
  let firstTry = false;
  useLearningResults.getState().update(id, (result) => {
    firstTry = result.attempts === 0 && pass;
    return {
      ...result,
      attempts: result.attempts + 1,
      passed: result.passed || pass,
      firstTry: result.firstTry || firstTry,
      best: Math.max(result.best, correct),
      total,
    };
  });
  return firstTry;
}
