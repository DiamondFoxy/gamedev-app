import { listen } from "@tauri-apps/api/event";
import { create } from "zustand";
import { loadDeviceProfile } from "../../lib/device-storage";
import type { Role } from "../learning/model";
import { localAvailable, localAction, type LocalUser } from "./provider";

type AuthState = {
  status: "loading" | "guest" | "signedIn";
  user: LocalUser | null;
  role: Role;
  notice: string;
  needsAdmin: boolean;
};
export const useSession = create<AuthState>(() => ({
  status: "loading",
  user: null,
  role: "guest",
  notice: "",
  needsAdmin: false,
}));
export function useRole(): Role {
  return useSession((state) => state.role);
}
export function acceptIdentity(user: LocalUser | null) {
  useSession.setState({
    user,
    status: user ? "signedIn" : "guest",
    role: user
      ? user.must_change || (user.role === "admin" && !user.admin_mode)
        ? "free"
        : user.role
      : "guest",
    ...(user?.admin_mode ? { needsAdmin: false } : {}),
  });
}
export function authNotice(notice: string) {
  useSession.setState({ notice });
  window.setTimeout(() => {
    if (useSession.getState().notice === notice)
      useSession.setState({ notice: "" });
  }, 5000);
}
let pending: { route: string; run: () => Promise<void> } | undefined;
export function afterSignIn(action?: {
  route: string;
  run: () => Promise<void>;
}) {
  pending = action;
}
export async function completeSignInAction(route: string) {
  const action = pending;
  pending = undefined;
  if (action?.route === route) await action.run();
}
let queue = Promise.resolve<unknown>(undefined);
export function serializeAuth<T>(work: () => Promise<T>): Promise<T> {
  const result = queue.catch(() => undefined).then(work);
  queue = result;
  return result;
}
export function safeRoute(route?: string | null) {
  return route &&
    route.startsWith("/") &&
    !route.startsWith("//") &&
    !route.startsWith("/signin") &&
    route.length <= 500
    ? route
    : "/";
}
export const signInPath = (route: string, switching = false) =>
  "/signin?returnTo=" +
  encodeURIComponent(safeRoute(route)) +
  (switching ? "&switch=1" : "");
export async function restoreAccountBeforeLaunch(
  navigate: (route: string) => void,
) {
  return serializeAuth(async () => {
    if (!localAvailable && import.meta.env.VITE_RELAY_URL) {
      const { restoreWebSocialSession } = await import("./social-flow");
      if (await restoreWebSocialSession()) return;
    }
    let user: LocalUser | null = null;
    const initial = location.hash;
    try {
      // Native bootstrap resolves the session and reads its last route within the same IPC.
      const result = localAvailable
        ? await localAction<{
            user: LocalUser | null;
            route?: string;
            needsAdmin?: boolean;
          }>("bootstrap")
        : { user: null };
      user = result.user;
      if ("needsAdmin" in result && result.needsAdmin) {
        useSession.setState({ needsAdmin: true });
        if (!initial || initial === "#/") navigate("/signin?setup=1");
      }
      const route = result.route && safeRoute(result.route);
      if (
        user &&
        !user.must_change &&
        route &&
        (initial === "" || initial === "#/") &&
        location.hash === initial
      ) {
        sessionStorage.setItem("learning-visit-started", "1");
        navigate(route);
      }
      await loadDeviceProfile(user?.id ?? null);
    } catch (error) {
      console.warn("Could not load the local profile.", error);
    }
    acceptIdentity(user);
    if (localAvailable) {
      const synchronize = () =>
        void serializeAuth(async () => {
          if (!useSession.getState().user) return;
          const account = await localAction<LocalUser | null>("session");
          const previous = useSession.getState().user;
          if (account?.id !== previous?.id)
            await loadDeviceProfile(account?.id ?? null);
          if (
            account?.id !== previous?.id ||
            account?.admin_mode !== previous?.admin_mode
          )
            acceptIdentity(account);
        }).catch(console.error);
      let lastActivity = 0;
      const keepAdminActive = (event: Event) => {
        if (
          !event.isTrusted ||
          !useSession.getState().user?.admin_mode ||
          Date.now() - lastActivity < 60000
        )
          return;
        lastActivity = Date.now();
        void localAction<{ user: LocalUser | null }>("adminActivity")
          .then(({ user: current }) => {
            if (
              current?.id === useSession.getState().user?.id &&
              !current?.admin_mode
            )
              acceptIdentity(current);
          })
          .catch(synchronize);
      };
      window.addEventListener("focus", synchronize);
      window.addEventListener("pointerdown", keepAdminActive);
      window.addEventListener("keydown", keepAdminActive);
      window.setInterval(synchronize, 30000);
      void listen(
        "local-auth-changed",
        () =>
          void serializeAuth(async () => {
            const account = await localAction<LocalUser | null>("session");
            const previous = useSession.getState().user;
            if (previous?.id !== account?.id) {
              try {
                await loadDeviceProfile(account?.id ?? null);
              } catch (error) {
                console.error(
                  "Could not load the changed account’s data.",
                  error,
                );
              }
            }
            acceptIdentity(account);
          }).catch(console.error),
      ).catch(console.error);
    }
  });
}
