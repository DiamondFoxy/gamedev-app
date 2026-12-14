import { useEffect, useRef, useState } from "react";
import { Button, Status } from "../../components/ui";
import type { Provider } from "./social-flow";

export function SocialButtons({
  admin = false,
  remember = true,
  destination = "/",
}: {
  admin?: boolean;
  remember?: boolean;
  destination?: string;
} = {}) {
  const [message, setMessage] = useState("");
  const [device, setDevice] = useState<{ code: string; url: string }>();
  const pending = useRef<AbortController>();
  const [busy, setBusy] = useState(false);
  const configured = Boolean(import.meta.env.VITE_RELAY_URL);
  useEffect(() => () => pending.current?.abort(), []);
  const options = { admin, remember, destination };
  const start = async (name: string) => {
    if (!configured) {
      setMessage(name + " sign-in isn’t set up yet.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { startSocial } = await import("./social-flow");
      await startSocial(name.toLowerCase() as Provider, options);
      setMessage("Finish signing in in your browser, then return to the app.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Sign-in could not start.",
      );
    } finally {
      setBusy(false);
    }
  };
  const showCode = async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setMessage("");
    setDevice(undefined);
    try {
      const { startGitHubDevice } = await import("./social-flow");
      await startGitHubDevice(
        options,
        (code, url) => setDevice({ code, url }),
        controller.signal,
      );
    } catch (error) {
      if (!controller.signal.aborted)
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not start device sign-in.",
        );
    }
  };
  return (
    <div className="stack">
      {(["Google", "GitHub"] as const).map((provider) => (
        <Button
          type="button"
          key={provider}
          disabled={busy}
          onClick={() => void start(provider)}
        >
          Continue with {provider}
        </Button>
      ))}
      {configured && (
        <Button type="button" onClick={() => void showCode()}>
          Show code
        </Button>
      )}
      {device && (
        <Status>
          GitHub device code <strong>{device.code}</strong>{" "}
          <a href={device.url} target="_blank" rel="noreferrer">
            Open GitHub device verification
          </a>
        </Status>
      )}
      {message && <Status>{message}</Status>}
    </div>
  );
}
