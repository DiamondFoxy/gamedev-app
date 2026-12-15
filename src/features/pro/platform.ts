import { invoke, isTauri } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
export const platform = isTauri()
  ? /Android/i.test(navigator.userAgent)
    ? "android"
    : /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
      ? "ios"
      : "desktop"
  : "web";
export const nativeMobile = platform === "android" || platform === "ios";
export async function openExternal(url: string) {
  const target = new URL(url);
  if (target.protocol !== "https:" && target.protocol !== "mailto:")
    throw new Error("Cannot open this URL.");
  if (isTauri()) await openUrl(target.toString());
  else window.location.assign(target.toString());
}
export function mobileBilling(
  action: "prices" | "purchase" | "restore" | "manage",
  userId: string,
  interval = "yearly",
) {
  const key =
    platform === "ios"
      ? import.meta.env.VITE_REVENUECAT_IOS_KEY
      : import.meta.env.VITE_REVENUECAT_ANDROID_KEY;
  if (!key) throw new Error("Store billing is unavailable.");
  return invoke<{
    weekly?: string;
    monthly?: string;
    yearly?: string;
    url?: string;
    cancelled?: boolean;
  }>("plugin:mobile-billing|store", {
    payload: { action, userId, key, interval },
  });
}
