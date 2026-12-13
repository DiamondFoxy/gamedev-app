import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import type { Update } from "@tauri-apps/plugin-updater";
import { Button, Status } from "../../components/ui";
import { appConfig } from "../../app.config";
import { openExternal, platform } from "../pro/platform";
import { desktop } from "./window";

export function isNewer(candidate?: string) {
  if (!candidate || !/^\d+\.\d+\.\d+$/.test(candidate)) return false;
  const expected = candidate.split(".").map(Number);
  const actual = appConfig.version.split(".").map(Number);
  const index = expected.findIndex(
    (value, position) => value !== actual[position],
  );
  return index >= 0 && expected[index] > actual[index];
}
export function UpdateBanner({
  minimum,
  android,
}: {
  minimum?: string;
  android?: { version: string; url: string };
}) {
  const [update, setUpdate] = useState<Update | null>(null);
  const [message, setMessage] = useState("");
  const [installing, setInstalling] = useState(false);
  useEffect(() => {
    if (!desktop) return;
    let disposed = false;
    let available: Update | null = null;
    void (async () => {
      if (!(await invoke<boolean>("updater_configured"))) return;
      const { check } = await import("@tauri-apps/plugin-updater");
      available = await check({ timeout: 10000 });
      if (!disposed) setUpdate(available);
      else await available?.close();
    })().catch(() => undefined);
    return () => {
      disposed = true;
      void available?.close();
    };
  }, []);
  const required = isNewer(minimum);
  const androidUpdate =
    platform === "android" &&
    isNewer(android?.version) &&
    android?.url?.startsWith("https:");
  if (!required && !update && !androidUpdate) return null;
  return (
    <Status>
      {required ? "Update required" : "Update available"} ·{" "}
      {update?.version ?? (androidUpdate ? android?.version : minimum)}{" "}
      {update && (
        <Button
          disabled={installing}
          onClick={() => {
            setInstalling(true);
            void update.downloadAndInstall().then(
              () => setMessage("Update installed. Restart the app."),
              (error) => {
                setMessage(String(error));
                setInstalling(false);
              },
            );
          }}
        >
          Install
        </Button>
      )}
      {androidUpdate && (
        <Button
          onClick={() =>
            void openExternal(android!.url).catch((error) =>
              setMessage(error.message),
            )
          }
        >
          Download APK
        </Button>
      )}
      {message && <span>{message}</span>}
    </Status>
  );
}
