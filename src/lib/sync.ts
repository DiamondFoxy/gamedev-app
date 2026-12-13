import type { RewardState } from "../features/rewards/model";
import { useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { backend, checked } from "../services/supabase";
import { deviceStorage } from "./device-storage";
import type { Activity } from "../features/learning/progress";

export type Resume = { lesson: string; step: number; time: string };
export type Snippet = {
  id: string;
  title: string;
  exercise_id: string | null;
  language: string;
  code: string;
  updated_at: string;
  deleted_at?: string | null;
};
type Change =
  | { kind: "activity"; value: Activity }
  | {
      kind: "preference";
      value: { field_key: string; field_value: unknown; changed_at: string };
    }
  | {
      kind: "reward";
      value: {
        receipt_id: string;
        action_name: "checkin" | "quest" | "buy";
        item_key: string | null;
        queued_at: string;
      };
    }
  | { kind: "resume"; value: Resume }
  | { kind: "snippet"; value: Snippet }
  | {
      kind: "check";
      value: { exercise_key: string; source_code: string; receipt: string };
    };
type Entry = Change & { id: string; owner: string; failure?: string };

export const useDeviceSync = create<{
  queue: Entry[];
  lastSync: Record<string, string>;
  activity: Record<
    string,
    { activities: Record<string, Activity>; resume?: Resume }
  >;
  snippets: Record<string, Snippet[]>;
  wallets: Record<string, RewardState>;
  save: (entry: Entry) => void;
}>()(
  persist(
    (set) => ({
      queue: [],
      lastSync: {},
      activity: {},
      snippets: {},
      wallets: {},
      save: (entry) => set(({ queue }) => ({ queue: [...queue, entry] })),
    }),
    {
      name: "account-sync",
      storage: createJSONStorage(() => deviceStorage),
      partialize: ({ queue, lastSync, activity, snippets, wallets }) => ({
        queue,
        lastSync,
        activity,
        snippets,
        wallets,
      }),
    },
  ),
);
export const useSyncStatus = create<{ syncing: boolean; lastSync?: string }>(
  () => ({ syncing: false }),
);

export function enqueue(owner: string, change: Change) {
  useDeviceSync.getState().save({ ...change, id: crypto.randomUUID(), owner });
}

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}
const online = () => navigator.onLine;
export const useOnline = () => useSyncExternalStore(subscribeOnline, online);

async function send(entry: Entry) {
  const api = backend();
  if (entry.kind === "resume")
    return checked(
      api.rpc("sync_resume", {
        lesson_key: entry.value.lesson,
        step_number: entry.value.step,
        changed_at: entry.value.time,
      }),
    );
  if (entry.kind === "snippet")
    return checked(api.rpc("sync_snippet", { snippet: entry.value }));
  if (entry.kind === "preference")
    return checked(api.rpc("sync_preference", entry.value));
  if (entry.kind === "reward")
    return checked(api.rpc("sync_reward", entry.value));
  if (entry.kind === "check")
    return checked(api.rpc("finish_lab", entry.value));
  const a = entry.value;
  return checked(
    api.rpc("record_activity", {
      lesson_id: a.lesson,
      activity_kind: a.kind,
      activity_index: a.index,
      answer: a.choice ?? null,
    }),
  );
}

let running = false;
export function useAccountSync(owner: string | undefined) {
  const cache = useQueryClient();

  const lastSync = useDeviceSync((s) =>
    owner ? s.lastSync[owner] : undefined,
  );
  useEffect(() => useSyncStatus.setState({ lastSync }), [lastSync]);
  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    async function flush() {
      if (cancelled || !navigator.onLine || running) return;
      const entries = useDeviceSync
        .getState()
        .queue.filter((item) => item.owner === owner && !item.failure);
      if (!entries.length) return;
      running = true;
      useSyncStatus.setState({ syncing: true });
      let changed = false;
      try {
        for (const entry of entries) {
          if (cancelled) break;
          try {
            await send(entry);
            useDeviceSync.setState((state) => ({
              queue: state.queue.filter((item) => item.id !== entry.id),
              lastSync: {
                ...state.lastSync,
                [entry.owner]: new Date().toISOString(),
              },
            }));
            changed = true;
          } catch (error) {
            const response = error as { message?: string; code?: string };
            if (
              !response.code ||
              !/^(P0001|22\w{3}|23\w{3})$/.test(response.code)
            )
              break;
            useDeviceSync.setState((state) => ({
              queue: state.queue.map((item) =>
                item.id === entry.id
                  ? {
                      ...item,
                      failure:
                        response.message ?? "Server rejected the change.",
                    }
                  : item,
              ),
            }));
          }
        }
        if (changed)
          await cache.invalidateQueries({
            predicate: ({ queryKey }) =>
              [
                "activity",
                "code-snippets",
                "rewards",
                "lab-attempts",
                "account-preferences",
                "role",
              ].includes(String(queryKey[0])),
          });
      } finally {
        running = false;
        useSyncStatus.setState({ syncing: false });
      }
    }
    let debounce = window.setTimeout(() => void flush(), 450);
    const stop = useDeviceSync.subscribe((next, previous) => {
      if (next.queue === previous.queue) return;
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => void flush(), 450);
    });
    const periodic = window.setInterval(() => void flush(), 15000);
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    return () => {
      cancelled = true;
      stop();
      window.clearTimeout(debounce);
      window.clearInterval(periodic);
      window.removeEventListener("online", onOnline);
    };
  }, [owner, cache]);
}
