import { useSyncExternalStore } from "react";
import { useAppSettings } from "../account/settings-data";
import { useRole, useSession } from "../account/session";
import type { Role } from "../learning/model";

const prefix = "gamedev:creator-demo:";
const changes = "gamedev:creator-demo";
const ephemeral = new Set<string>();

function subscribe(listener: () => void) {
  window.addEventListener(changes, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changes, listener);
    window.removeEventListener("storage", listener);
  };
}

export function activateDemoPro(owner?: string) {
  const key = prefix + (owner ?? "guest");
  ephemeral.add(key);
  try {
    localStorage.setItem(key, "true");
  } catch {
    /* Keep the current-session entitlement. */
  }
  window.dispatchEvent(new Event(changes));
}

export function useEntitlementRole(override?: Role): Role {
  const signedRole = useRole();
  const owner = useSession((state) => state.user?.id);
  const testing = useAppSettings().data.app.unlockProForEveryone === true;
  const key = prefix + (owner ?? "guest");
  const demo = useSyncExternalStore(
    subscribe,
    () => {
      if (ephemeral.has(key)) return true;
      try {
        return localStorage.getItem(key) === "true";
      } catch {
        return false;
      }
    },
    () => false,
  );
  const role = override ?? signedRole;
  if (role === "admin" || role === "pro") return role;
  return testing || (override === undefined && demo) ? "pro" : role;
}
