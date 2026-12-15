import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrent, onOpenUrl } from "@tauri-apps/plugin-deep-link";
import { openExternal, platform } from "../pro/platform";
import { loadDeviceProfile } from "../../lib/device-storage";
import { socialNativeSignIn, type LocalUser } from "./provider";
import {
  acceptIdentity,
  authNotice,
  completeSignInAction,
  safeRoute,
} from "./session";

export type Provider = "google" | "github";
type Options = {
  remember: boolean;
  admin: boolean;
  destination: string;
  /** Link the sign-in to the account that is already signed in. */
  link?: boolean;
};
type Attempt = Options & { state: string; verifier: string; expires: number };
type RemoteUser = Pick<LocalUser, "id" | "email" | "name" | "avatar"> & {
  providers: Provider[];
};
type Receipt = { token: string; user: RemoteUser };
const pendingKey = "learning:social-attempt";
const sessionKey = "learning:social-session";
const mobileReturn = "gamedevlearning://auth/callback";
const base = import.meta.env.VITE_RELAY_URL?.trim();
const base64url = (data: Uint8Array) =>
  btoa(String.fromCharCode(...data))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (value: string) =>
  base64url(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
let navigate: ((route: string) => void) | undefined;

function endpoint(path: string) {
  if (!base) throw Error("Social sign-in isn’t set up yet.");
  const url = new URL(path, base);
  if (
    url.protocol !== "https:" &&
    !(import.meta.env.DEV && url.hostname === "127.0.0.1")
  )
    throw Error("Social sign-in requires an HTTPS relay.");
  return url;
}
async function request<T>(url: URL, body?: object, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
  } catch {
    throw Error(
      "Could not reach the sign-in relay. Check your connection and try again.",
    );
  }
  const data = await response.json();
  if (!response.ok)
    throw Error(data.error || "Sign-in is temporarily unavailable.");
  return data;
}
function attempt(options: Options) {
  if (options.admin && !isTauri())
    throw Error("Admin sign-in is available in the installed app.");
  const value = {
    ...options,
    state: random(),
    verifier: random(),
    expires: Date.now() + 240_000,
  };
  sessionStorage.setItem(pendingKey, JSON.stringify(value));
  return value;
}
function acceptRemote(user: RemoteUser) {
  acceptIdentity({
    ...user,
    role: "free",
    must_change: false,
    admin_mode: false,
  });
}
export function clearWebSocialSession() {
  sessionStorage.removeItem(sessionKey);
  localStorage.removeItem(sessionKey);
}
export async function restoreWebSocialSession() {
  if (isTauri() || !base) return false;
  const token =
    sessionStorage.getItem(sessionKey) ?? localStorage.getItem(sessionKey);
  if (!token) return false;
  try {
    const { user } = await request<{ user: RemoteUser }>(
      endpoint("/auth/session"),
      undefined,
      token,
    );
    await loadDeviceProfile(user.id);
    acceptRemote(user);
    return true;
  } catch {
    return false;
  }
}
async function finish(pending: Attempt, code: string) {
  const proof = { code, state: pending.state, verifier: pending.verifier };
  if (isTauri()) {
    const result = await socialNativeSignIn({
      ...proof,
      remember: pending.remember,
      admin: pending.admin,
      link: pending.link === true,
    });
    if (!result.user)
      throw Error("The device could not open the verified account.");
    if (result.warning) authNotice(result.warning);
  } else {
    const { token, user } = await request<Receipt>(
      endpoint("/auth/exchange"),
      proof,
    );
    clearWebSocialSession();
    (pending.remember ? localStorage : sessionStorage).setItem(
      sessionKey,
      token,
    );
    await loadDeviceProfile(user.id);
    acceptRemote(user);
    authNotice("Signed in as " + user.name + ".");
  }
  const destination = pending.admin ? "/admin" : safeRoute(pending.destination);
  navigate?.(destination);
  await completeSignInAction(destination);
}
async function receive(raw: string) {
  if (!base) return;
  const url = new URL(raw);
  const state = url.searchParams.get("oauth_state");
  if (!state) return;
  if (!isTauri()) {
    for (const key of ["oauth_state", "oauth_error", "oauth_code"])
      url.searchParams.delete(key);
    history.replaceState(history.state, "", url.href);
  }
  const stored = sessionStorage.getItem(pendingKey);
  if (!stored) return;
  const pending: Attempt = JSON.parse(stored);
  if (pending.state !== state || pending.expires <= Date.now()) return;
  sessionStorage.removeItem(pendingKey);
  const parameters = new URL(raw).searchParams;
  const error = parameters.get("oauth_error");
  if (error) {
    authNotice(
      error === "google-test-user"
        ? "Ask the team to add your Gmail as a test user."
        : "Sign-in was canceled or could not be verified.",
    );
    return;
  }
  const code = parameters.get("oauth_code");
  if (code) await finish(pending, code);
}
let initialized = false;
export async function initializeSocialReturns(
  callback: (route: string) => void,
) {
  navigate = callback;
  if (!base || initialized) return;
  initialized = true;
  const incoming = (address: string) =>
    void receive(address).catch((error) => authNotice(error.message));
  if (!isTauri()) incoming(location.href);
  else if (platform === "desktop") {
    await listen<string>("oauth-loopback", (event) => incoming(event.payload));
  } else {
    const accept = (urls: string[]) =>
      urls
        .filter((url) => url.startsWith(mobileReturn + "?"))
        .forEach(incoming);
    await onOpenUrl(accept);
    accept((await getCurrent()) ?? []);
  }
}
export async function startSocial(provider: Provider, options: Options) {
  const url = endpoint("/auth/" + provider + "/start");
  const pending = attempt(options);
  const target =
    platform === "desktop"
      ? await invoke<string>("oauth_loopback", { state: pending.state })
      : isTauri()
        ? mobileReturn
        : new URL(location.pathname, location.origin).href;
  url.search = new URLSearchParams({
    state: pending.state,
    challenge: await hash(pending.verifier),
    return: target,
    check: "1",
  }).toString();
  await request(url);
  url.searchParams.delete("check");
  if (isTauri()) await openExternal(url.href);
  else location.assign(url.href);
}
export async function startGitHubDevice(
  options: Options,
  shown: (code: string, url: string) => void,
  signal: AbortSignal,
) {
  const pending = attempt(options);
  const device = await request<{
    id: string;
    userCode: string;
    verificationUrl: string;
    interval: number;
    expires: number;
  }>(endpoint("/auth/github/device-start"), {
    state: pending.state,
    challenge: await hash(pending.verifier),
  });
  if (device.verificationUrl !== "https://github.com/login/device")
    throw Error("Invalid device verification address.");
  shown(device.userCode, device.verificationUrl);
  let interval = device.interval;
  while (!signal.aborted && Date.now() < device.expires) {
    await new Promise((resolve) => window.setTimeout(resolve, interval * 1000));
    if (signal.aborted) return;
    const result = await request<{ code?: string; interval?: number }>(
      endpoint("/auth/github/device-poll"),
      { id: device.id, state: pending.state, verifier: pending.verifier },
    );
    if (signal.aborted) return;
    if (result.code) {
      sessionStorage.removeItem(pendingKey);
      await finish(pending, result.code);
      return;
    }
    interval = result.interval ?? interval;
  }
  if (!signal.aborted)
    throw Error("The device code expired. Select Show code to start again.");
}
