import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import type { Update } from "@tauri-apps/plugin-updater";
import { Button, Status } from "../../components/ui";
import { appConfig } from "../../app.config";
import { openExternal, platform } from "../pro/platform";
import { desktop } from "./window";
import {
  androidRelease,
  androidReleaseApi,
  stableRelease,
} from "./android-release";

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
  const [publishedAndroid, setPublishedAndroid] =
    useState<ReturnType<typeof androidRelease>>();
  const [verifiedDownload, setVerifiedDownload] = useState<{
    kind: "deb" | "apk";
    version: string;
  }>();
  useEffect(() => {
    if (platform === "web" || platform === "ios") return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    void invoke<"deb" | "apk" | null>("release_download_kind")
      .then(async (kind) => {
        if (!kind || controller.signal.aborted) return;
        const response = await fetch(androidReleaseApi, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data: unknown = await response.json();
        const androidAsset = kind === "apk" ? androidRelease(data) : undefined;
        const version =
          kind === "apk" ? androidAsset?.version : stableRelease(data)?.version;
        if (controller.signal.aborted) return;
        setPublishedAndroid(androidAsset);
        if (version && isNewer(version)) setVerifiedDownload({ kind, version });
      })
      .catch(() => undefined)
      .finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);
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
    platform === "android"
      ? [publishedAndroid, android].find(
          (candidate) =>
            candidate &&
            isNewer(candidate.version) &&
            candidate.url.startsWith("https:"),
        )
      : undefined;
  if (!required && !update && !androidUpdate && !verifiedDownload) return null;
  return (
    <Status>
      {required ? "Update required" : "Update available"} ·{" "}
      {update?.version ??
        verifiedDownload?.version ??
        androidUpdate?.version ??
        minimum}{" "}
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
      {verifiedDownload && (
        <Button
          disabled={installing}
          onClick={() => {
            setInstalling(true);
            setMessage("Downloading and verifying the checksum…");
            void invoke<string>("download_verified_release", {
              version: verifiedDownload.version,
            })
              .then((path) => setMessage("Verified installer saved at " + path))
              .catch((error: unknown) => setMessage(String(error)))
              .finally(() => setInstalling(false));
          }}
        >
          {verifiedDownload.kind === "apk"
            ? "Download verified APK"
            : "Download verified Debian package"}
        </Button>
      )}
      {androidUpdate && !verifiedDownload && (
        <Button
          onClick={() =>
            void openExternal(androidUpdate.url).catch((error) =>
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
