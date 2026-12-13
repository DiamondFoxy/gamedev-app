import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button, Card, Heading, Status } from "../../components/ui";
import { auth } from "./provider";
import { PasswordStrength, RecoveryCode } from "./signin";
import { acceptIdentity, useSession } from "./session";
import { resizePhoto } from "../admin/local-data";

export function PasswordForm({ recovery = false }: { recovery?: boolean }) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function save(event: FormEvent) {
    event.preventDefault();
    if (password !== confirmation) {
      setError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await auth.changePassword(current, password);
      setCode(result.recoveryCode ?? "");
    } catch (error) {
      setError(String(error instanceof Error ? error.message : error));
    } finally {
      setBusy(false);
    }
  }
  if (code)
    return (
      <RecoveryCode
        code={code}
        done={() => {
          void auth.session().then(acceptIdentity);
          setCode("");
          navigate("/settings?tab=Account");
        }}
      />
    );
  return (
    <Card className="stack">
      <h2>{recovery ? "Change your temporary password" : "Change password"}</h2>
      <form className="stack" onSubmit={(event) => void save(event)}>
        <label className="field">
          Current password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </label>
        <label className="field">
          New password
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <PasswordStrength value={password} />
        <label className="field">
          Confirm password
          <input
            type="password"
            required
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </label>
        <Button variant="primary" disabled={busy}>
          Save password
        </Button>
      </form>
      {error && <Status error>{error}</Status>}
    </Card>
  );
}
export function Profile() {
  const user = useSession((state) => state.user);
  const [name, setName] = useState<string>();
  const [photo, setPhoto] = useState<string>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  if (!user) return <Navigate replace to="/signin" />;
  const avatar = photo ?? user.avatar;
  async function run(task: () => Promise<void>) {
    setError(false);
    try {
      await task();
    } catch (error) {
      setError(true);
      setMessage(error instanceof Error ? error.message : String(error));
    }
  }
  return (
    <>
      <Heading title="Profile" subtitle={user.email}>
        <Link className="button" to="/settings?tab=Account">
          Account settings
        </Link>
      </Heading>
      <div className="settings-panel stack">
        <Card className="stack">
          <h2>Your profile</h2>
          {avatar && (
            <img
              className="local-avatar large"
              src={avatar}
              alt="Account avatar"
            />
          )}
          <label className="field">
            Avatar photo
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file)
                  void run(async () =>
                    setPhoto(await resizePhoto(file, "128×128")),
                  );
              }}
            />
          </label>
          <label className="field">
            Display name
            <input
              value={name ?? user.name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
            />
          </label>
          <Button
            onClick={() =>
              void run(async () => {
                await auth.update(name ?? user.name, avatar);
                setMessage("Profile saved.");
              })
            }
          >
            Save profile
          </Button>
        </Card>
        <PasswordForm />
        <Card className="stack">
          <h2>Account removal</h2>
          <p>
            Another administrator can remove this account from Admin → Users.
          </p>
        </Card>
        {message && <Status error={error}>{message}</Status>}
      </div>
    </>
  );
}
