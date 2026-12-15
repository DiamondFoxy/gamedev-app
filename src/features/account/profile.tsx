import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button, Card, Heading, Status } from "../../components/ui";
import { auth, localAction, localAvailable } from "./provider";
import { PasswordStrength, RecoveryCode } from "./signin";
import { acceptIdentity, useSession } from "./session";
import { useRewards } from "../rewards/service";
import { useOwnedRewards } from "../rewards/earned";
import { defaults, usePreferences } from "../../lib/preferences";
import { hasFeature } from "../pro/plans";
import { CameraCapture, FrameEditor, PictureGallery } from "./avatar-picker";
import { bannerStyle, CourseBadgeIcon, ProfileIcon } from "../rewards/visuals";

const avatarSize = 400;
function avatarCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = avatarSize;
  const drawing = canvas.getContext("2d");
  if (!drawing) throw Error("This device could not open the image editor.");
  drawing.beginPath();
  drawing.arc(avatarSize / 2, avatarSize / 2, avatarSize / 2, 0, 2 * Math.PI);
  drawing.clip();
  return { canvas, drawing };
}
async function cropAvatar(file: File, zoom: number) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 5_000_000
  )
    throw Error("Choose a PNG, JPG or WebP image up to 5 MB.");
  const picture = await createImageBitmap(file);
  try {
    const { canvas, drawing } = avatarCanvas();
    const side = Math.min(picture.width, picture.height) / zoom;
    drawing.drawImage(
      picture,
      (picture.width - side) / 2,
      (picture.height - side) / 2,
      side,
      side,
      0,
      0,
      avatarSize,
      avatarSize,
    );
    return canvas.toDataURL("image/webp", 0.9);
  } finally {
    picture.close();
  }
}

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
export function Profile({ embedded = false }: { embedded?: boolean }) {
  const user = useSession((state) => state.user);
  const { state: rewards, config } = useRewards();
  const { owned, badges } = useOwnedRewards();
  const { preferences, set: setPreference } = usePreferences();
  const shopItem = (id: string, kind: string) =>
    owned[id] > 0
      ? config.shop.find((item) => item.id === id && item.kind === kind)
      : undefined;
  const icon = shopItem(preferences.profileIcon, "icon");
  const banner = shopItem(preferences.banner, "banner");
  const earnedBadges = badges.filter((badge) => badge.done);
  const [name, setName] = useState<string>();
  const [photo, setPhoto] = useState<string>();
  const [file, setFile] = useState<File>();
  const [zoom, setZoom] = useState(1);
  const [username, setUsername] = useState<string>();
  const [availability, setAvailability] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!localAvailable || !username || username === user?.username) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void localAction<boolean>("usernameAvailable", { username })
        .then((available) => {
          if (active)
            setAvailability(
              available ? "Username available." : "Username unavailable.",
            );
        })
        .catch(() => {
          if (active) setAvailability("Could not check the username.");
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [username, user?.username]);
  if (!user) return <Navigate replace to="/signin" />;
  const avatar = photo ?? user.avatar;
  const level = 1 + Math.floor(rewards.xp / (config.rules.level_xp || 100));
  async function run(task: () => Promise<void>) {
    setError(false);
    try {
      await task();
    } catch (error) {
      setError(true);
      setMessage(error instanceof Error ? error.message : String(error));
    }
  }
  const save = (image = avatar) =>
    run(async () => {
      await auth.update(name ?? user.name, image, username || undefined);
      setPhoto(undefined);
      setFile(undefined);
      setMessage("Profile saved.");
    });
  return (
    <>
      {!embedded && (
        <Heading title="Profile" subtitle={user.email}>
          <Link className="button" to="/settings?tab=Account">
            Account settings
          </Link>
        </Heading>
      )}
      <div className={embedded ? "stack" : "settings-panel stack"}>
        <Card className="stack profile-card">
          <h2>Profile</h2>
          <div
            className={"profile-hero" + (banner ? " with-banner" : "")}
            style={bannerStyle(banner)}
          >
            <div className="profile-photo">
              {avatar ? (
                <img
                  className="profile-avatar"
                  src={avatar}
                  width={400}
                  height={400}
                  alt="Profile photo"
                />
              ) : (
                <span className="profile-avatar profile-initials" aria-hidden>
                  {user.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => Array.from(part)[0])
                    .join("")
                    .toLocaleUpperCase()}
                </span>
              )}
              <div className="actions">
                <label className="button">
                  Change photo
                  <input
                    type="file"
                    hidden
                    aria-label="Change photo"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => {
                      const image = event.target.files?.[0];
                      event.target.value = "";
                      if (image)
                        void run(async () => {
                          setPhoto(await cropAvatar(image, 1));
                          setFile(image);
                          setZoom(1);
                          setEditing(true);
                        });
                    }}
                  />
                </label>
                <Button
                  variant="quiet"
                  disabled={!avatar}
                  onClick={() => {
                    setFile(undefined);
                    setPhoto("");
                    void save("");
                  }}
                >
                  Remove
                </Button>
              </div>
            </div>
            <div className="stack profile-details">
              <span className="profile-name">{user.name}</span>
              <span className="muted">
                {user.username ? "@" + user.username : user.email}
              </span>
              <div className="actions" aria-label="Roles">
                <span
                  className={user.role === "admin" ? "badge pro" : "badge free"}
                >
                  {user.role === "admin" ? "Admin" : "User"}
                </span>
                {user.role === "pro" && <span className="badge pro">PRO</span>}
                {user.role === "plus" && (
                  <span className="badge free">PLUS</span>
                )}
              </div>
              <span>
                Level {level} · {rewards.gems} gems
              </span>
              {icon && (
                <span className="row profile-reward-icon">
                  <ProfileIcon item={icon} size={32} label={icon.title} />
                  <span className="small">{icon.title}</span>
                </span>
              )}
              {earnedBadges.length > 0 && (
                <div className="badge-shelf compact" aria-label="Course badges">
                  {earnedBadges.map((badge) => (
                    <CourseBadgeIcon key={badge.id} badge={badge} size={32} />
                  ))}
                </div>
              )}
              <Link className="small" to="/rewards#shop">
                Change icon, frame or banner
              </Link>
              <Button
                aria-expanded={editing}
                onClick={() => setEditing((open) => !open)}
              >
                Edit profile
              </Button>
            </div>
          </div>
          {editing && (
            <div className="stack profile-edit">
              {file && (
                <label>
                  Zoom{" "}
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step=".1"
                    value={zoom}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      setZoom(value);
                      void run(async () =>
                        setPhoto(await cropAvatar(file, value)),
                      );
                    }}
                  />
                </label>
              )}
              <CameraCapture
                onPhoto={(picture) => {
                  setFile(undefined);
                  setPhoto(picture);
                }}
              />
              <PictureGallery
                icons={config.shop.filter(
                  (item) => item.kind === "icon" && owned[item.id] > 0,
                )}
                onPick={(picture) => {
                  setFile(undefined);
                  setPhoto(picture);
                }}
              />
              <FrameEditor
                frames={config.shop.filter(
                  (item) =>
                    item.kind === "frame" &&
                    (owned[item.id] > 0 || hasFeature(user.role, "appearance")),
                )}
                frame={preferences.frame}
                custom={{ ...defaults.customFrame, ...preferences.customFrame }}
                anyColor={hasFeature(user.role, "appearance")}
                onChange={(frame, customFrame) =>
                  setPreference(
                    customFrame ? { frame, customFrame } : { frame },
                  )
                }
              />
              {localAvailable && (
                <label className="field">
                  Username
                  <input
                    value={username ?? user.username ?? ""}
                    minLength={3}
                    maxLength={20}
                    pattern="[A-Za-z0-9_]{3,20}"
                    onChange={(event) => {
                      setAvailability("");
                      setUsername(event.target.value);
                    }}
                  />
                  <span role="status">{availability}</span>
                </label>
              )}
              <label className="field">
                Display name
                <input
                  value={name ?? user.name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={30}
                />
              </label>
              <Button variant="primary" onClick={() => void save()}>
                Save profile
              </Button>
            </div>
          )}
          {message && <Status error={error}>{message}</Status>}
        </Card>
        {!embedded && <PasswordForm />}
      </div>
    </>
  );
}
