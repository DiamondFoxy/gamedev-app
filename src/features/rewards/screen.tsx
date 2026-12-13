import { SignInLink } from "../account/signin";
import { useAppSettings } from "../account/settings-data";
import { useDraftValue } from "../admin/inline";
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

import { motion } from "framer-motion";
import { Flame, Gem, Gift, Trophy } from "lucide-react";
import {
  Button,
  Card,
  Heading,
  Progress,
  Slot,
  Status,
} from "../../components/ui";
import { usePreferences } from "../../lib/preferences";
import { useSession } from "../account/session";
import { bonusLesson, useRewards } from "./service";
import { boundaries, countdown, dateKey, type ShopItem } from "./model";
const kinds = {
  theme: "Theme",
  badge: "Badge",
  frame: "Avatar Frame",
  lesson: "Bonus Lesson",
  freeze: "Streak Freeze",
  trial: "Creator Tier Trial",
};
export function Rewards() {
  const { hash } = useLocation();
  const flags = useAppSettings().data?.app.navigation;
  const navigation = useDraftValue(
    { scope: "app", item: "app", field: "navigation" },
    flags,
  );
  const showShop = !navigation?.some(
    (item) => item.route === "/rewards#shop" && item.hidden,
  );
  useEffect(() => {
    if (!hash) return;
    const frame = requestAnimationFrame(() =>
      document
        .getElementById(hash.slice(1))
        ?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [hash]);
  const { state, config, quests, events, action, error, loading } =
    useRewards();
  const id = useSession((s) => s.user?.id);
  const set = usePreferences((s) => s.set);
  const [time, setTime] = useState(() => new Date());
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [celebration, setCelebration] = useState(0);
  const [bonus, setBonus] = useState<{ title: string; text: string }>();
  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const ratio = config.rules.level_xp || 100;
  const checked = state.last_checkin === dateKey(time);
  const lastClaimed = (id: string) => {
    const key = state.claims
      .filter((claim) => claim.startsWith("quest:" + id + ":"))
      .at(-1);
    return key ? (state.claimed_at?.[key] ?? "Previous period") : "Never";
  };
  const run = async (fn: () => Promise<void | "queued">, success: string) => {
    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      const result = await fn();
      if (result === "queued") {
        setMessage(
          "Reward request saved on this device. Your balance updates after sync.",
        );
        return;
      }
      setMessage(success);
      setCelebration((n) => n + 1);
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "The action failed.");
    } finally {
      setBusy(false);
    }
  };
  async function equip(item: ShopItem) {
    if (item.kind === "theme")
      set({
        theme: "midnight",
        accent: item.id === "retro" ? "#fdcb6e" : "#00cec9",
      });
    if (item.kind === "frame") set({ frame: item.id });
    if (item.kind === "badge") set({ badge: item.title });
    if (item.kind === "lesson")
      setBonus({
        title: item.title,
        text: await bonusLesson(item.id, config),
      });
  }
  return (
    <>
      <Heading
        title="Rewards & Gem Shop"
        subtitle="Keep your streak alive and unlock extras with gems."
      >
        <div className="bar">
          <span className="button">
            <Gem size={16} className="gold" />
            {state.gems} Gems
          </span>
          <span className="button">
            <Flame size={16} className="teal" />
            {state.streak} Day Streak
          </span>
        </div>
      </Heading>
      {error && <Status error>Could not load all rewards.</Status>}
      {message && (
        <Status error={failed}>
          {!failed && (
            <motion.span
              className="celebration"
              key={celebration}
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
            >
              <Gift size={16} />
            </motion.span>
          )}{" "}
          {message}
        </Status>
      )}
      <div className="grid">
        <Card className="reward-card">
          <div className="row">
            <h3 id="daily">Daily Check-In</h3>
            <span className="badge pro">
              +
              {
                config.rules.check_in[
                  (checked
                    ? Math.max(0, state.streak - 1)
                    : state.last_checkin === dateKey(new Date(+time - 86400000))
                      ? state.streak
                      : 0) % 7
                ]
              }{" "}
              Gems
            </span>
          </div>
          <p>
            Claim every day to grow your streak counter and earn bonus gems.
          </p>
          <p className="small">
            Last claimed · {state.last_checkin ?? "Never"} · Next reset in{" "}
            {countdown(boundaries("daily", time).end, time)}
          </p>
          <Button
            variant="primary"
            disabled={busy || checked || loading}
            onClick={() =>
              void run(() => action("checkin"), "Daily reward claimed.")
            }
          >
            {checked ? "Claimed ✓" : "Claim Daily Reward"}
          </Button>
        </Card>
        {quests
          .filter((q) => q.period !== "daily")
          .map((q) => (
            <Card className="reward-card" key={q.id}>
              <div className="row">
                <h3>{q.title}</h3>
                <span className="badge pro">+{q.gems} Gems</span>
              </div>
              <p>
                {q.period === "weekly"
                  ? "Complete at least " +
                    q.target +
                    " lesson steps this week to collect your chest."
                  : "Finish " +
                    q.target +
                    " lessons this month to earn your gem drop."}
              </p>
              <p className="small">
                Last claimed · {lastClaimed(q.id)} · Next reset in{" "}
                {countdown(q.end, time)}
              </p>
              <Button
                variant="primary"
                disabled={
                  busy || state.claims.includes(q.key) || q.progress < q.target
                }
                onClick={() =>
                  void run(() => action("quest", q.id), "Quest reward claimed.")
                }
              >
                {state.claims.includes(q.key)
                  ? "Claimed ✓"
                  : q.period === "weekly"
                    ? "Claim Weekly Reward"
                    : "Claim Monthly Reward"}
              </Button>
            </Card>
          ))}
      </div>
      {showShop && (
        <>
          <div className="section-title">
            <h2 id="shop">Rewards Shop</h2>
          </div>
          <div className="grid">
            {config.shop.map((item) => {
              const owned = state.inventory[item.id] ?? 0;
              const canEquip = ["theme", "frame", "badge", "lesson"].includes(
                item.kind,
              );
              return (
                <Card key={item.id} className="reward-card lift">
                  <Slot
                    name={"shop_" + item.kind + "_" + item.id}
                    size="320×180"
                    src={item.image}
                  />
                  <div className="row path-meta">
                    <span className="tag">{kinds[item.kind]}</span>
                    <span className="badge pro">{item.price} Gems</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="small">{item.description}</p>
                  {item.kind === "trial" && !id ? (
                    <SignInLink className="button">
                      Sign in for a trial
                    </SignInLink>
                  ) : (
                    <Button
                      disabled={
                        busy ||
                        loading ||
                        ((!owned || !canEquip) && state.gems < item.price)
                      }
                      onClick={() =>
                        void run(
                          () =>
                            owned && canEquip
                              ? equip(item)
                              : action("buy", item.id),
                          owned && canEquip
                            ? "Reward opened."
                            : "Reward unlocked.",
                        )
                      }
                    >
                      {owned && canEquip
                        ? item.kind === "lesson"
                          ? "Open workshop"
                          : "Unlocked ✓ · Equip"
                        : item.kind === "freeze"
                          ? "Buy freeze · " + owned + " owned"
                          : "Unlock with " + item.price + " Gems"}
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}
      <Card className="dashboard-stats">
        <h2>7-day check-in calendar</h2>{" "}
        <div className="reward-days">
          {config.rules.check_in.map((amount, i) => (
            <span
              className={checked && (state.streak - 1) % 7 === i ? "today" : ""}
              key={i}
              title={"Day " + (i + 1) + (i === 6 ? " mystery chest" : "")}
            >
              <small>{i + 1}</small>
              {i === 6 ? <Gift size={14} /> : amount}
            </span>
          ))}
        </div>
      </Card>
      {bonus && (
        <Card className="dashboard-stats">
          <div className="row">
            <h2>{bonus.title}</h2>
            <Button onClick={() => setBonus(undefined)}>Close</Button>
          </div>
          <p>{bonus.text}</p>
        </Card>
      )}
      <div className="section-title">
        <h2 id="quests">Daily Quests</h2>
        <span className="muted small">
          Resets in {countdown(boundaries("daily", time).end, time)}
        </span>
      </div>
      <div className="grid">
        {quests
          .filter((q) => q.period === "daily")
          .map((q) => (
            <Card className="reward-card" key={q.id}>
              <h3>{q.title}</h3>
              <p>
                {q.progress} / {q.target}
              </p>
              <Progress value={(100 * q.progress) / q.target} label={q.title} />
              <Button
                disabled={
                  busy || q.progress < q.target || state.claims.includes(q.key)
                }
                onClick={() =>
                  void run(() => action("quest", q.id), "Quest reward claimed.")
                }
              >
                {state.claims.includes(q.key)
                  ? "Claimed"
                  : "Claim " + q.gems + " Gems"}
              </Button>
            </Card>
          ))}
      </div>
      <div className="section-title">
        <h2 id="achievements">Achievements</h2>
        <span className="tag">
          Level {1 + Math.floor(state.xp / ratio)} · {state.xp} XP
        </span>
      </div>
      <Progress
        label="Progress to next level"
        value={(100 * (state.xp % ratio)) / ratio}
      />
      <div className="grid dashboard-stats">
        {config.achievements.map((a) => {
          const achieved =
            events.filter((e) => e.kind === a.kind).length >= a.target;
          return (
            <Card key={a.id}>
              <Trophy className={achieved ? "gold" : "muted"} size={20} />
              <h3>{a.title}</h3>
              <p>{achieved ? "Unlocked" : "Locked"}</p>
            </Card>
          );
        })}
      </div>
    </>
  );
}
