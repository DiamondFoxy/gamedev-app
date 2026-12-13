import { canRead } from "../learning/model";
import { useEntitlementRole } from "../pro/entitlement";
import { mergeRows, useContent } from "../admin/local-data";
import type { Snippet } from "../../lib/sync";
import exercises from "./device-exercises.json";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { deviceStorage, registerProfileStore } from "../../lib/device-storage";
import { spendGuestGems } from "../rewards/service";
import { checkCode, type Exercise, type Language } from "./model";
type Attempt = { count: number; passed: boolean };
const useLocalLab = create<{
  attempts: Record<string, Attempt>;
  drafts: Record<string, string>;
  snippets: Snippet[];
  hints: Record<string, Record<number, string>>;
  draft: (id: string, code: string) => void;
  checked: (id: string, passed: boolean) => void;
  hint: (id: string, index: number, value: string) => void;
  save: (entry: Snippet) => void;
  remove: (id: string) => void;
}>()(
  persist(
    (set) => ({
      attempts: {},
      drafts: {},
      snippets: [],
      hints: {},
      draft: (id, code) =>
        set((state) => ({ drafts: { ...state.drafts, [id]: code } })),
      checked: (id, passed) =>
        set((state) => ({
          attempts: {
            ...state.attempts,
            [id]: {
              count: (state.attempts[id]?.count ?? 0) + 1,
              passed: Boolean(state.attempts[id]?.passed || passed),
            },
          },
        })),
      hint: (id, index, value) =>
        set((state) => ({
          hints: {
            ...state.hints,
            [id]: { ...state.hints[id], [index]: value },
          },
        })),
      save: (entry) =>
        set((state) => ({
          snippets: [
            entry,
            ...state.snippets.filter((item) => item.id !== entry.id),
          ],
        })),
      remove: (id) =>
        set((state) => ({
          snippets: state.snippets.filter((item) => item.id !== id),
        })),
    }),
    {
      name: "lab-device",
      storage: createJSONStorage(() => deviceStorage),
      skipHydration: true,
    },
  ),
);

export const localExercises = exercises as Exercise[];
export function useLabCatalog() {
  const result = useContent();
  return {
    ...result,
    data: mergeRows(localExercises, result.data?.content.exercises),
  };
}
export function useExercise(id: string) {
  const role = useEntitlementRole();
  const catalog = useLabCatalog();
  const item = catalog.data.find((item) => item.id === id);
  const exercise = {
    ...catalog,
    data: item && canRead(role, item.pro) ? item : null,
  };
  const state = useLocalLab();
  const deviceKey = "guest:" + id;
  const progress = state.attempts[deviceKey] ?? { count: 0, passed: false };
  async function check(code: string) {
    if (!exercise.data) throw new Error("Exercise unavailable.");
    const result = checkCode(exercise.data.tests, code);
    state.checked(
      deviceKey,
      result.length > 0 && result.every((row) => row.passed),
    );
    return result;
  }
  async function hint(index: number) {
    const existing = useLocalLab.getState().hints[deviceKey]?.[index];
    if (existing) return existing;
    const hint = exercise.data?.hints?.[index];
    if (!hint) throw new Error("This hint is unavailable.");
    spendGuestGems(5);
    state.hint(deviceKey, index, hint);
    return hint;
  }
  async function solution() {
    if (progress.count < 3 || !exercise.data?.solution)
      throw new Error("Run checks three times to unlock the solution.");
    return exercise.data.solution;
  }
  return {
    exercise,
    progress,
    hints: state.hints[deviceKey] ?? {},
    code: state.drafts[deviceKey] ?? exercise.data?.starter ?? "",
    draft: (code: string) => state.draft(deviceKey, code),
    check,
    hint,
    solution,
  };
}
export function useSnippets() {
  const state = useLocalLab();
  async function save(
    input: Pick<Snippet, "title" | "exercise_id" | "language" | "code">,
  ) {
    if (input.code.length > 30000 || input.title.length > 100)
      throw new Error("Choose a shorter snippet or name.");
    state.save({
      ...input,
      id: crypto.randomUUID(),
      updated_at: new Date().toISOString(),
    });
  }
  async function rename(id: string, title: string) {
    const row = state.snippets.find((row) => row.id === id);
    const name = title.trim();
    if (!row || !name || name.length > 100)
      throw new Error("Enter a snippet name from 1 to 100 characters.");
    state.save({ ...row, title: name, updated_at: new Date().toISOString() });
  }
  async function remove(id: string) {
    state.remove(id);
  }
  return {
    rows: state.snippets.map((row) => ({
      ...row,
      language: row.language as Language,
    })),
    loading: false,
    error: null as Error | null,
    save,
    rename,
    remove,
  };
}

registerProfileStore(
  () => useLocalLab.setState(useLocalLab.getInitialState(), true),
  () => useLocalLab.persist.rehydrate(),
);
