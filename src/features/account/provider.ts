import {
  acceptIdentity,
  authNotice,
  serializeAuth,
  useSession,
} from "./session";
import { invoke, isTauri } from "@tauri-apps/api/core";
import {
  flushDeviceStorage,
  loadDeviceProfile,
} from "../../lib/device-storage";

export type LocalUser = {
  id: string;
  name: string;
  email: string;
  role: "free" | "plus" | "pro" | "admin";
  avatar: string;
  username?: string | null;
  must_change: boolean;
  admin_mode: boolean;
};
type Result = {
  user?: LocalUser;
  recoveryCode?: string;
  warning?: string;
  upgradeRequired?: boolean;
  email?: string;
};
export type AdminEnrollmentStatus = { enabled: boolean };
export interface AuthProvider {
  session(): Promise<LocalUser | null>;
  accounts(): Promise<Pick<LocalUser, "id" | "email" | "name" | "avatar">[]>;
  signIn(
    email: string,
    password: string,
    remember: boolean,
    adminMode?: boolean,
  ): Promise<Result>;
  enableAdmin(password: string): Promise<Result>;
  upgradeAdmin(
    email: string,
    password: string,
    remember: boolean,
  ): Promise<Result>;
  userMode(): Promise<Result>;
  switchAccount(
    email: string,
    password: string,
    remember: boolean,
  ): Promise<Result>;
  signUp(
    name: string,
    email: string,
    password: string,
    remember: boolean,
    setup?: boolean,
  ): Promise<Result>;
  recover(email: string, code: string, password: string): Promise<Result>;
  signOut(): Promise<void>;
  signOutAll(): Promise<void>;
  changePassword(current: string, password: string): Promise<Result>;
  registerAdmin(
    name: string,
    email: string,
    password: string,
    remember: boolean,
  ): Promise<Result>;
  update(name: string, avatar: string, username?: string): Promise<LocalUser>;
  /** Google and GitHub sign-ins linked to this device account. */
  linkedAccounts(): Promise<string[]>;
  /** Deletes the signed-in account after the password (or email for social-only accounts). */
  deleteAccount(current: string, confirm: string): Promise<void>;
}
export const localAvailable = isTauri();
export function localAction<T>(
  action: string,
  data: Record<string, unknown> = {},
) {
  return invoke<T>("local_account", { action, data }).catch(
    (error: unknown) => {
      throw Error(
        typeof error === "string"
          ? error
          : "Could not complete the local account request.",
      );
    },
  );
}
function switchAction<T>(action: string, data: Record<string, unknown> = {}) {
  return serializeAuth(async () => {
    await flushDeviceStorage();
    const result = await localAction<T>(action, data);
    const response = result as Result | null;
    if (response?.upgradeRequired) return result;
    const user =
      response?.user ??
      (response ? await localAction<LocalUser | null>("session") : null);
    try {
      await loadDeviceProfile(user?.id ?? null);
    } catch (error) {
      console.error("Unable to reload profile data.", error);
      authNotice("Your account changed. Some saved data could not be loaded.");
    }
    acceptIdentity(user);
    if (user)
      authNotice("Signed in as " + user.name + ". Your progress was saved.");
    return result;
  });
}
export function socialNativeSignIn(data: Record<string, unknown>) {
  return switchAction<Result>("socialSignIn", data);
}
function signOut() {
  if (localAvailable) return switchAction<void>("signout");
  return serializeAuth(async () => {
    const { clearWebSocialSession } = await import("./social-flow");
    clearWebSocialSession();
    await flushDeviceStorage();
    await loadDeviceProfile(null);
    acceptIdentity(null);
  });
}
export async function refreshProfile() {
  return serializeAuth(async () => {
    await flushDeviceStorage();
    await loadDeviceProfile(useSession.getState().user?.id ?? null);
  });
}
export async function refreshIdentity() {
  const user = await localAction<LocalUser | null>("session");
  acceptIdentity(user);
}
export const auth: AuthProvider = {
  session: () =>
    localAvailable ? localAction("session") : Promise.resolve(null),
  accounts: () =>
    localAvailable ? localAction("accounts") : Promise.resolve([]),
  signIn: (email, password, remember, adminMode) =>
    switchAction("signin", { email, password, remember, admin: adminMode }),
  enableAdmin: (password) => switchAction("adminMode", { password }),
  upgradeAdmin: (email, password, remember) =>
    switchAction("upgradeAdmin", { email, password, remember }),
  userMode: () => switchAction("userMode"),
  switchAccount: (email, password, remember) =>
    switchAction("signin", { email, password, remember }),
  signUp: (name, email, password, remember, setup) =>
    switchAction(setup ? "setupAdmin" : "signup", {
      name,
      email,
      password,
      remember,
    }),
  recover: (email, code, password) =>
    switchAction("recover", { email, code, password }),
  signOut,
  signOutAll: () => switchAction("signoutAll"),
  changePassword: (current, password) =>
    localAction("change", { current, password }),
  registerAdmin: (name, email, password, remember) =>
    switchAction("registerAdmin", {
      name,
      email,
      password,
      remember,
    }),
  linkedAccounts: async () =>
    localAvailable
      ? (await localAction<{ providers: string[] }>("linkedAccounts")).providers
      : [],
  deleteAccount: async (current, confirm) => {
    if (!localAvailable)
      throw Error("Delete your account from the installed app.");
    await switchAction<void>("delete", { current, confirm });
    authNotice("Account deleted.");
  },
  update: async (name, avatar, username) => {
    const user = await localAction<LocalUser>("update", {
      name,
      avatar,
      username,
    });
    acceptIdentity(user);
    return user;
  },
};
