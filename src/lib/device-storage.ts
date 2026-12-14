import { invoke, isTauri } from "@tauri-apps/api/core";
import type { StateStorage } from "zustand/middleware";
import { browserState } from "./indexed-state";

const native = isTauri();
let owner: string | null = null;
let initialized = false;
let hydrating = false;
let cache: Record<string, string> = {};
const hydrators = new Set<() => Promise<void>>();
const waiting = new Map<string, string | null>();
let inFlight: Promise<void> = Promise.resolve();
let timer: number | undefined;

const storageKey = (name: string, id: string | null) =>
  id ? id + ":" + name : name;
export function registerProfileStore(
  reset: () => void,
  read: () => Promise<void> | void,
) {
  const hydrate = async () => {
    reset();
    await read();
  };
  hydrators.add(hydrate);
  if (initialized && !hydrating) void read();
}

async function commit() {
  window.clearTimeout(timer);
  if (!waiting.size) return inFlight;
  const values = Object.fromEntries(waiting);
  waiting.clear();
  const id = owner;
  inFlight = inFlight
    .catch(() => undefined)
    .then(async () => {
      if (native) await invoke("local_state_batch", { owner: id, values });
      else
        await Promise.all(
          Object.entries(values).map(([name, value]) =>
            browserState(storageKey(name, id), value),
          ),
        );
      for (const [name, value] of Object.entries(values)) {
        const key = storageKey(name, id);
        if (localStorage.getItem(key) === value) localStorage.removeItem(key);
      }
    })
    .catch((error) => {
      if (owner === id)
        for (const [name, value] of Object.entries(values))
          if (!waiting.has(name)) waiting.set(name, value);
      throw error;
    });
  return inFlight;
}

export async function flushDeviceStorage() {
  await inFlight.catch(() => undefined);
  if (waiting.size) await commit();
}

export async function loadDeviceProfile(id: string | null) {
  if (owner !== id) {
    window.clearTimeout(timer);
    waiting.clear(); // Backup entries remain scoped to the outgoing account.
  }
  owner = id;
  cache = {};
  hydrating = true;
  initialized = true;
  let loadError: unknown;
  try {
    if (native)
      cache = await invoke<Record<string, string>>("local_profile_snapshot", {
        owner: id,
      });
  } catch (error) {
    loadError = error;
  }
  try {
    await Promise.all([...hydrators].map((read) => read()));
  } finally {
    hydrating = false;
  }
  if (loadError) throw loadError;
  return deviceStorage.getItem("last-route");
}

function queue(name: string, value: string | null) {
  if (hydrating || !initialized) return;
  if (value === null) delete cache[name];
  else cache[name] = value;
  const key = storageKey(name, owner);
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* SQLite and IndexedDB do not depend on the emergency copy. */
  }
  waiting.set(name, value);
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void commit().catch(console.error), 500);
}

export const deviceStorage: StateStorage = {
  async getItem(name) {
    const backup = localStorage.getItem(storageKey(name, owner));
    const saved = native
      ? cache[name]
      : await browserState(storageKey(name, owner));
    if (backup !== null && backup !== saved) {
      if (hydrating && !waiting.has(name)) {
        cache[name] = backup;
        waiting.set(name, backup);
        window.clearTimeout(timer);
        timer = window.setTimeout(
          () => void commit().catch(console.error),
          500,
        );
      } else queue(name, backup);
    }
    return backup ?? saved ?? null;
  },
  setItem: (name, value) => queue(name, value),
  removeItem: (name) => queue(name, null),
};

window.addEventListener("pagehide", () => {
  void flushDeviceStorage().catch(console.error);
});
