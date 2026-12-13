import { useState } from "react";
import { Button, Status } from "../../components/ui";

export function SocialButtons() {
  const [message, setMessage] = useState("");
  return (
    <div className="stack">
      {(["Google", "GitHub"] as const).map((provider) => (
        <Button
          type="button"
          key={provider}
          onClick={() => setMessage(provider + " sign-in isn’t set up yet.")}
        >
          Continue with {provider}
        </Button>
      ))}
      {message && <Status>{message}</Status>}
    </div>
  );
}
