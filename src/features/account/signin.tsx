import { SocialButtons } from "./social-buttons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Link,
  Navigate,
  useNavigate,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import { Shield, UserRound } from "lucide-react";
import { Button, Card, Heading, Status } from "../../components/ui";
import {
  auth,
  localAction,
  localAvailable,
  type AdminEnrollmentStatus,
} from "./provider";
import {
  afterSignIn,
  completeSignInAction,
  safeRoute,
  signInPath,
  useSession,
} from "./session";

type Mode = "signin" | "signup" | "recover" | "upgrade";
export function PasswordStrength({ value }: { value: string }) {
  const score =
    Number(value.length >= 8) +
    Number(value.length >= 12) +
    Number(/[A-Z]/.test(value) && /[a-z]/.test(value)) +
    Number(/[0-9]/.test(value)) +
    Number(/[^a-z0-9]/i.test(value));
  return (
    <div className="stack small">
      <meter min={0} max={5} value={score} aria-label="Password strength" />
      <span>
        Strength · {score < 2 ? "Weak" : score < 4 ? "Fair" : "Strong"}
      </span>
    </div>
  );
}
export function RecoveryCode({
  code,
  done,
}: {
  code: string;
  done: () => void;
}) {
  return (
    <Card className="stack">
      <h2>Save your recovery code</h2>
      <p>
        Write this code down and keep it somewhere safe. It can be used once to
        reset your password.
      </p>
      <code className="selectable">{code}</code>
      <Button variant="primary" onClick={done}>
        I saved the code
      </Button>
    </Card>
  );
}
export function SignInLink({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const { pathname, search, hash } = useLocation();
  return (
    <Link className={className} to={signInPath(pathname + search + hash)}>
      {children}
    </Link>
  );
}
export function SignIn() {
  const ref = useRef<HTMLDialogElement>(null);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="account-dialog"
      aria-label="Local account sign-in"
      onCancel={(event) => {
        event.preventDefault();
        afterSignIn(undefined);
        navigate(safeRoute(params.get("returnTo")), { replace: true });
      }}
    >
      <SignInForm />
    </dialog>
  );
}
function SignInForm() {
  const signedIn = useSession((state) => state.status === "signedIn");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const needsAdmin = useSession((state) => state.needsAdmin);
  const [setup] = useState(needsAdmin || params.get("setup") === "1");
  const elevate = params.get("adminMode") === "1";
  const [adminTab, setAdminTab] = useState(
    elevate || params.get("tab") === "admin",
  );
  const destination = params.has("returnTo")
    ? safeRoute(params.get("returnTo"))
    : adminTab || setup
      ? "/admin"
      : "/";
  const switching = params.get("switch") === "1";
  const finish = () =>
    navigate(mode === "upgrade" ? "/admin" : destination, { replace: true });
  const [mode, setMode] = useState<Mode>(setup ? "signup" : "signin");
  const [chosenEmail, setEmail] = useState<string>();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const [remember, setRemember] = useState(true);
  const passwordInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (mode === "upgrade") passwordInput.current?.focus();
  }, [mode]);
  const enrollment = useQuery({
    queryKey: ["admin-enrollment"],
    queryFn: () => localAction<AdminEnrollmentStatus>("adminEnrollmentStatus"),
    enabled: localAvailable && adminTab && !setup && !elevate,
    networkMode: "always",
    staleTime: 0,
  });
  const accounts = useQuery({
    queryKey: ["local-accounts"],
    queryFn: auth.accounts,
    enabled: localAvailable,
    networkMode: "always",
  });
  const email =
    chosenEmail ?? (mode === "signin" ? (accounts.data?.[0]?.email ?? "") : "");
  const enrollmentBlocked =
    adminTab &&
    !setup &&
    (mode === "signup" || mode === "upgrade") &&
    enrollment.data?.enabled === false;
  const title =
    mode === "upgrade"
      ? "Make this account an admin"
      : setup
        ? "Create the first admin account"
        : adminTab
          ? mode === "signup"
            ? "Create admin account"
            : "Sign in as Admin"
          : mode === "signin"
            ? "Sign in"
            : mode === "signup"
              ? "Create an account"
              : "Recover account";
  if (signedIn && !switching && !elevate && !busy && !recovery && !continuing)
    return <Navigate to={destination} replace />;
  if (recovery)
    return (
      <>
        {message && <Status error>{message}</Status>}
        <RecoveryCode code={recovery} done={finish} />
      </>
    );
  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    if (
      (mode === "signup" || mode === "recover") &&
      password !== confirmation
    ) {
      setMessage("The passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      const response =
        mode === "upgrade"
          ? await auth.upgradeAdmin(email, password, remember)
          : mode === "signin"
            ? elevate
              ? await auth.enableAdmin(password)
              : await auth.signIn(email, password, remember, adminTab)
            : mode === "signup"
              ? adminTab && !setup
                ? await auth.registerAdmin(name, email, password, remember)
                : await auth.signUp(name, email, password, remember, setup)
              : await auth.recover(email, code, password);
      if (response.upgradeRequired && response.email) {
        setEmail(response.email);
        change("upgrade");
        return;
      }
      await completeSignInAction(destination).catch(() =>
        setMessage("Signed in. Open My Code and retry the save."),
      );
      if (response.recoveryCode) {
        setRecovery(response.recoveryCode);
        if (response.warning) setMessage(response.warning);
      } else if (response.warning) {
        setMessage(response.warning);
        setContinuing(true);
      } else finish();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not complete that request.",
      );
    } finally {
      setBusy(false);
    }
  }
  function change(next: Mode) {
    setMode(next);
    setPassword("");
    setConfirmation("");
    setCode("");
    setMessage("");
  }
  return (
    <div className="form-panel">
      <Heading
        title={title}
        subtitle="Your account and progress stay on this device."
      />
      <Card className="stack">
        {(mode === "signin" || setup) && !elevate && (
          <SocialButtons
            admin={adminTab || setup}
            remember={remember}
            destination={destination}
          />
        )}
        {localAvailable ? (
          <>
            {!setup && !elevate && (
              <div
                className="account-tabs"
                role="group"
                aria-label="Sign-in mode"
              >
                <Button
                  aria-pressed={!adminTab}
                  onClick={() => {
                    setAdminTab(false);
                    change("signin");
                  }}
                >
                  <UserRound size={15} /> User
                </Button>
                <Button
                  aria-pressed={adminTab}
                  onClick={() => {
                    setAdminTab(true);
                    change("signin");
                  }}
                >
                  <Shield size={15} /> Admin
                </Button>
              </div>
            )}
            {adminTab && mode === "signin" && (
              <p className="muted">
                Use an admin account to open the Admin Panel.
              </p>
            )}
            {mode === "signin" &&
              switching &&
              !elevate &&
              Boolean(accounts.data?.length) && (
                <div className="stack">
                  <h2>Switch account</h2>
                  {accounts.data?.map((account) => (
                    <Button
                      key={account.id}
                      onClick={() => setEmail(account.email)}
                      aria-pressed={email === account.email}
                    >
                      {account.avatar && (
                        <img
                          className="local-avatar"
                          src={account.avatar}
                          alt=""
                        />
                      )}{" "}
                      {account.name} · {account.email}
                    </Button>
                  ))}
                </div>
              )}
            {enrollmentBlocked ? (
              <Status>
                Admin self-registration is disabled on this device.
              </Status>
            ) : continuing ? (
              <Button onClick={finish}>Continue</Button>
            ) : (
              <>
                <form
                  className="stack"
                  onSubmit={(event) => void submit(event)}
                >
                  {mode === "signup" && (
                    <label className="field">
                      Name
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        maxLength={100}
                        autoComplete="name"
                      />
                    </label>
                  )}
                  {!elevate && (
                    <label className="field">
                      Username or email
                      <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        maxLength={254}
                        autoComplete="username"
                        readOnly={mode === "upgrade"}
                      />
                    </label>
                  )}
                  {mode === "recover" && (
                    <label className="field">
                      Recovery code
                      <input
                        required
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        autoComplete="off"
                      />
                    </label>
                  )}
                  <label className="field">
                    {mode === "signin" || mode === "upgrade"
                      ? "Password"
                      : "New password"}
                    <input
                      ref={passwordInput}
                      required
                      minLength={8}
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={
                        mode === "signin" || mode === "upgrade"
                          ? "current-password"
                          : "new-password"
                      }
                    />
                  </label>
                  {(mode === "signup" || mode === "recover") && (
                    <>
                      <PasswordStrength value={password} />
                      <label className="field">
                        Confirm password
                        <input
                          required
                          type="password"
                          value={confirmation}
                          onChange={(e) => setConfirmation(e.target.value)}
                          autoComplete="new-password"
                        />
                      </label>
                    </>
                  )}
                  {!elevate &&
                    (mode === "signin" ||
                      mode === "signup" ||
                      mode === "upgrade") &&
                    !/iPhone|iPad/i.test(navigator.userAgent) && (
                      <label className="bar">
                        <input
                          type="checkbox"
                          checked={remember}
                          onChange={(e) => setRemember(e.target.checked)}
                        />{" "}
                        Keep me signed in
                      </label>
                    )}
                  <Button variant="primary" disabled={busy}>
                    {busy ? (
                      <>
                        <span className="auth-spinner" aria-hidden /> Working…
                      </>
                    ) : mode === "upgrade" ? (
                      "Upgrade to Admin"
                    ) : (
                      title
                    )}
                  </Button>
                </form>
              </>
            )}
            {message && <Status error={!continuing}>{message}</Status>}
            {!continuing && adminTab && !setup && !elevate && (
              <div className="actions">
                {mode === "signin" && !switching && (
                  <>
                    <span className="muted">Need an admin account?</span>
                    <Button variant="quiet" onClick={() => change("signup")}>
                      Create admin account
                    </Button>
                  </>
                )}
                {mode === "upgrade" && (
                  <>
                    {!switching && (
                      <Button
                        variant="quiet"
                        onClick={() => {
                          setEmail("");
                          change("signup");
                        }}
                      >
                        Create a separate admin account
                      </Button>
                    )}
                    <Button
                      variant="quiet"
                      onClick={() => {
                        setAdminTab(false);
                        change("signin");
                      }}
                    >
                      Sign in as a user
                    </Button>
                  </>
                )}
                {mode === "signup" && (
                  <Button variant="quiet" onClick={() => change("signin")}>
                    Back to sign in
                  </Button>
                )}
              </div>
            )}
            {!continuing && !adminTab && !setup && (
              <div className="actions">
                {mode === "signin" ? (
                  <>
                    {!switching && (
                      <Button variant="quiet" onClick={() => change("signup")}>
                        Create free account
                      </Button>
                    )}
                    <Button variant="quiet" onClick={() => change("recover")}>
                      Forgot password?
                    </Button>
                  </>
                ) : (
                  <Button variant="quiet" onClick={() => change("signin")}>
                    Back to sign in
                  </Button>
                )}
              </div>
            )}
          </>
        ) : (
          <Status>
            Local accounts are available in the installed app. You can learn as
            a guest here.
          </Status>
        )}
        <Link
          className="text-link"
          to={
            setup || (adminTab && !params.has("returnTo")) ? "/" : destination
          }
          onClick={() => afterSignIn(undefined)}
        >
          Continue as guest
        </Link>
      </Card>
    </div>
  );
}
