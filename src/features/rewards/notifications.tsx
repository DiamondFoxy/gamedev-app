import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isTauri } from "@tauri-apps/api/core";
import { Bell } from "lucide-react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Button, Card } from "../../components/ui";
import { useRewards } from "./service";
import { dateKey } from "./model";
import { platform } from "../pro/platform";

type Notice = { id: string; text: string; url: string };
const types = {
  daily: "Daily reward",
  streak: "Streak at risk",
  quests: "Quest progress",
  other: "Weekly and monthly rewards",
  updates: "Update notifications",
};
type Preferences = Record<keyof typeof types, boolean> & {
  time: string;
  quietStart: string;
  quietEnd: string;
};
type Inbox = {
  preferences: Preferences;
  read: string[];
  set: (patch: Partial<Preferences>) => void;
  dismiss: (items: string[]) => void;
};
const useInbox = create<Inbox>()(
  persist(
    (set) => ({
      preferences: {
        daily: true,
        streak: true,
        quests: true,
        other: true,
        updates: true,
        time: "18:00",
        quietStart: "22:00",
        quietEnd: "07:00",
      },
      read: [],
      set: (patch) =>
        set((state) => ({ preferences: { ...state.preferences, ...patch } })),
      dismiss: (items) =>
        set((state) => ({
          read: [...new Set([...state.read, ...items])].slice(-500),
        })),
    }),
    { name: "gdl-notifications" },
  ),
);

export const useUpdateNotice = create<{ version?: string }>(() => ({}));
const updateToastId = 905;

export function useSystemUpdateNotice() {
  const version = useUpdateNotice((state) => state.version);
  const enabled = useInbox((state) => state.preferences.updates !== false);
  const navigate = useNavigate();
  useEffect(() => {
    if (!isTauri()) return;
    let active = true;
    let removeListener: (() => void) | undefined;
    void import("@tauri-apps/plugin-notification")
      .then(async ({ onAction }) => {
        const listener = await onAction(({ notification }) => {
          if (active && notification?.id === updateToastId)
            navigate("/?updates=1");
        });
        if (active) removeListener = () => void listener.unregister();
        else await listener.unregister();
      })
      .catch(() => undefined);
    return () => {
      active = false;
      removeListener?.();
    };
  }, [navigate]);
  useEffect(() => {
    if (!isTauri() || !enabled || !version) return;
    let active = true;
    void import("@tauri-apps/plugin-notification")
      .then(async ({ isPermissionGranted, sendNotification }) => {
        if (!(await isPermissionGranted()) || !active) return;
        const key = "gamedev:system-update-notice";
        if (localStorage.getItem(key) === version) return;
        sendNotification({
          id: updateToastId,
          title: "Update available: v" + version,
          body: "Open the app’s Update panel to install it.",
          ...(platform === "android" ? { icon: "gdl_notification" } : {}),
        });
        localStorage.setItem(key, version);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [enabled, version]);
}

export function NotificationSettings() {
  const { preferences, set } = useInbox();
  const [systemStatus, setSystemStatus] = useState("");
  return (
    <Card className="stack">
      <h2>Notifications</h2>
      {Object.entries(types).map(([key, label]) => (
        <label key={key} className="bar">
          <input
            type="checkbox"
            checked={preferences[key as keyof typeof types] !== false}
            onChange={(event) => set({ [key]: event.target.checked })}
          />
          {label}
        </label>
      ))}
      {(
        [
          ["time", "Daily reminder time"],
          ["quietStart", "Quiet hours start"],
          ["quietEnd", "Quiet hours end"],
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="field">
          {label}
          <input
            type="time"
            value={preferences[key]}
            onChange={(event) => set({ [key]: event.target.value })}
          />
        </label>
      ))}
      <p className="muted">Reminders appear in the app while it is running.</p>
      {isTauri() && (
        <div className="stack">
          <p className="muted">
            Allow system notifications to see update alerts outside the app
            window.
          </p>
          <Button
            onClick={() => {
              void import("@tauri-apps/plugin-notification")
                .then(async ({ isPermissionGranted, requestPermission }) => {
                  const allowed =
                    (await isPermissionGranted()) ||
                    (await requestPermission()) === "granted";
                  if (allowed) set({ updates: true });
                  setSystemStatus(
                    allowed
                      ? "System notifications are allowed."
                      : "Enable notifications in your device settings.",
                  );
                })
                .catch(() =>
                  setSystemStatus("System notifications are unavailable."),
                );
            }}
          >
            Allow system update alerts
          </Button>
          <span role="status">{systemStatus}</span>
        </div>
      )}
    </Card>
  );
}

export function Notifications() {
  const { state, quests } = useRewards();
  const { preferences, read, dismiss } = useInbox();
  const updateVersion = useUpdateNotice((state) => state.version);
  const [date, setDate] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setDate(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = dateKey(date);
  const now = [date.getHours(), date.getMinutes()]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
  const quiet =
    preferences.quietStart < preferences.quietEnd
      ? now >= preferences.quietStart && now < preferences.quietEnd
      : now >= preferences.quietStart || now < preferences.quietEnd;
  const items: Notice[] = [];
  if (updateVersion && preferences.updates !== false)
    items.push({
      id: "update:" + updateVersion,
      text: "Update available: v" + updateVersion,
      url: "/?updates=1",
    });
  if (!quiet) {
    if (
      preferences.daily &&
      state.last_checkin !== today &&
      now >= preferences.time
    )
      items.push({
        id: "daily:" + today,
        text: "Your daily reward is ready.",
        url: "/rewards#daily",
      });
    if (
      preferences.streak &&
      state.streak > 0 &&
      state.last_checkin !== today &&
      now >= "21:00"
    )
      items.push({
        id: "streak:" + today,
        text: "Your streak is at risk. Claim your daily reward.",
        url: "/rewards#daily",
      });
    for (const quest of quests) {
      if (state.claims.includes(quest.key)) continue;
      if (
        preferences.other &&
        quest.period !== "daily" &&
        quest.progress >= quest.target
      )
        items.push({
          id: quest.key,
          text: quest.title + " is ready to claim.",
          url: "/rewards#quests",
        });
      else if (preferences.quests && quest.target - quest.progress === 1)
        items.push({
          id: quest.key + ":almost",
          text: "One more step to finish " + quest.title + ".",
          url: "/rewards#quests",
        });
    }
  }
  const unread = items.filter((item) => !read.includes(item.id));
  return (
    <details className="update-control">
      <summary
        className="button quiet"
        aria-label={"Notifications, " + unread.length + " unread"}
      >
        <Bell size={16} />
        {unread.length > 0 && <span>{unread.length}</span>}
      </summary>
      <section
        className="card stack update-panel"
        aria-label="Notification inbox"
      >
        <strong>Notifications</strong>
        {!unread.length && <p>You're all caught up.</p>}
        {unread.map((item) => (
          <div key={item.id} className="stack">
            <Link to={item.url} onClick={() => dismiss([item.id])}>
              {item.text}
            </Link>
            <Button onClick={() => dismiss([item.id])}>Mark as read</Button>
          </div>
        ))}
        {unread.length > 0 && (
          <Button onClick={() => dismiss(unread.map(({ id }) => id))}>
            Clear all
          </Button>
        )}
        <Link to="/settings?tab=Notifications">Notification settings</Link>
      </section>
    </details>
  );
}
