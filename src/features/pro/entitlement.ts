import { useSyncExternalStore } from "react";
import { useAppSettings } from "../account/settings-data";
import { useRole, useSession } from "../account/session";
import type { Role } from "../learning/model";

const prefix = "gamedev:creator-demo:";
const changes = "gamedev:creator-demo";
const ephemeral = new Map<string, DemoPlan>();
type DemoPlan = "plus" | "pro";

function subscribe(listener: () => void) {
  window.addEventListener(changes, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changes, listener);
    window.removeEventListener("storage", listener);
  };
}

/** Demo upgrade used until store billing is live. `true` is the legacy pro value. */
export function activateDemoPlan(plan: DemoPlan, owner?: string) {
  const key = prefix + (owner ?? "guest");
  ephemeral.set(key, plan);
  try {
    localStorage.setItem(key, plan === "pro" ? "true" : plan);
  } catch {
    /* Keep the current-session entitlement. */
  }
  window.dispatchEvent(new Event(changes));
}
export const activateDemoPro = (owner?: string) =>
  activateDemoPlan("pro", owner);

function storedPlan(key: string): DemoPlan | null {
  const current = ephemeral.get(key);
  if (current) return current;
  try {
    const value = localStorage.getItem(key);
    return value === "true" ? "pro" : value === "plus" ? "plus" : null;
  } catch {
    return null;
  }
}

export function useEntitlementRole(override?: Role): Role {
  const signedRole = useRole();
  const owner = useSession((state) => state.user?.id);
  const testing = useAppSettings().data.app.unlockProForEveryone === true;
  const key = prefix + (owner ?? "guest");
  const demo = useSyncExternalStore(
    subscribe,
    () => storedPlan(key),
    () => null,
  );
  const role = override ?? signedRole;
  if (role === "admin" || role === "pro") return role;
  if (testing) return "pro";
  if (override !== undefined) return role;
  if (demo === "pro") return "pro";
  if (role === "plus" || demo === "plus") return "plus";
  return role;
}
