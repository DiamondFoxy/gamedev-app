import { useCallback, useEffect, useState } from "react";
import { Button, Card } from "../../components/ui";

type Provider = {
  configured: boolean;
  callback: string | null;
  scopes: string[];
};
type Health = {
  ok: boolean;
  storageConfigured: boolean;
  sessionConfigured: boolean;
  webReturn: string | null;
  providers: { google: Provider; github: Provider };
};

const status = (ok: boolean) => (ok ? "OK" : "NEEDS ME");

export function SignInDiagnostics() {
  const [health, setHealth] = useState<Health>();
  const [reachability, setReachability] = useState("Checking…");
  const [copied, setCopied] = useState("");
  const relay = import.meta.env.VITE_RELAY_URL?.trim() ?? "";
  const check = useCallback(async () => {
    setHealth(undefined);
    if (!relay) {
      setReachability("NEEDS ME · This build has no relay URL.");
      return;
    }
    setReachability("Checking…");
    try {
      const url = new URL("/health", relay);
      if (
        url.protocol !== "https:" &&
        !(import.meta.env.DEV && url.hostname === "127.0.0.1")
      )
        throw Error();
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      const result: Health = await response.json();
      if (
        !response.ok ||
        result.ok !== true ||
        !result.providers?.google ||
        !result.providers?.github
      )
        throw Error();
      setHealth(result);
      setReachability("OK · Relay responded to /health.");
    } catch {
      setReachability(
        "NEEDS ME · The relay health check did not respond. Check the URL and deployment.",
      );
    }
  }, [relay]);
  useEffect(() => {
    void check();
  }, [check]);
  const rows = [
    ["Relay", reachability],
    [
      "Account storage and session signing",
      status(Boolean(health?.storageConfigured && health.sessionConfigured)),
    ],
    ...(["google", "github"] as const).map((key) => {
      const provider = health?.providers[key];
      const name = key === "google" ? "Google" : "GitHub";
      if (!provider)
        return [
          name + " configuration",
          "NEEDS ME · Deploy and configure this provider on the relay.",
        ];
      const expected = new URL("/auth/" + key + "/callback", relay).href;
      return [
        name + " configuration",
        status(provider.configured && provider.callback === expected) +
          " · Relay callback " +
          (provider.callback ?? "unset") +
          " · Expected " +
          expected +
          " · Scopes " +
          provider.scopes.join(", "),
      ];
    }),
    [
      "Google Cloud Console",
      "NEEDS ME · Verify Web application, External consent and test users in Google Cloud.",
    ],
    [
      "GitHub OAuth settings",
      "NEEDS ME · Verify the registered callback and Device Flow in GitHub.",
    ],
    [
      "Web return address",
      health?.webReturn ?? "NEEDS ME · Configure OAUTH_WEB_RETURN.",
    ],
    [
      "Desktop loopback and Android return",
      "Pending live verification. Test both provider callbacks on the installed builds.",
    ],
  ];
  return (
    <Card className="stack">
      <h2>Sign-in diagnostics</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>
              <strong>{label}</strong>
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="actions">
        <Button onClick={() => void check()}>Run checks again</Button>
        <Button
          onClick={() => {
            void navigator.clipboard
              .writeText(
                rows.map(([label, value]) => label + " — " + value).join("\n"),
              )
              .then(
                () => setCopied("Diagnostics copied."),
                () =>
                  setCopied(
                    "Clipboard unavailable. You can select and copy the results.",
                  ),
              );
          }}
        >
          Copy diagnostics
        </Button>
      </div>
      <p role="status">{copied}</p>
    </Card>
  );
}
