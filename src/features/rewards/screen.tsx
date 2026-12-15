import { SignInLink } from "../account/signin";
import { useAppSettings } from "../account/settings-data";
import { useDraftValue } from "../admin/inline";
import { useLocation, useNavigate } from "react-router-dom";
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
import {
  earnLabel,
  earnProgress,
  isBuyable,
  kindLabels as kinds,
  shopSections,
} from "./collection";
import { useOwnedRewards } from "./earned";
import { CourseBadgeIcon, RewardPreview } from "./visuals";
import { appearanceDefaults, presets } from "../settings/themes";
const equippable = [
  "course",
  "theme",
  "icon",
  "frame",
  "banner",
  "badge",
  "lesson",
];
export function Rewards() {
  const { hash } = useLocation();
  const navigate = useNavigate();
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
  const { preferences, set } = usePreferences();
  const { owned, stats, badges } = useOwnedRewards();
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
    const preset = presets.find((theme) => theme.reward === item.id);
    if (item.kind === "theme" && preset)
      set({
        appearance: {
          ...appearanceDefaults,
          ...preferences.appearance,
          selected: preset.id,
          scheme: "preset",
        },
      });
    else if (item.kind === "theme")
      set({
        theme: "midnight",
        accent: item.id === "retro" ? "#fdcb6e" : "#00cec9",
      });
    if (item.kind === "course")
      navigate("/paths/" + item.id.replace(/^course-/, ""));
    if (item.kind === "icon") set({ profileIcon: item.id });
    if (item.kind === "banner") set({ banner: item.id });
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
          <p className="muted">
            Earn rewards by learning, or unlock them with gems. Items marked
            Earn only can't be bought.
          </p>
          {shopSections.map(([kind, heading]) => {
            const items = config.shop.filter((item) => item.kind === kind);
            if (!items.length) return null;
            return (
              <section key={kind} className="stack" aria-label={heading}>
                <h3 className="shop-heading">{heading}</h3>
                <div className="grid">
                  {items.map((item) => {
                    const have = owned[item.id] ?? 0;
                    const canEquip = equippable.includes(item.kind);
                    const goal = earnProgress(item, stats);
                    const fresh =
                      state.claimed_at?.["earned:" + item.id] &&
                      Date.now() -
                        Date.parse(state.claimed_at["earned:" + item.id]) <
                        7 * 86400000;
                    const equipped =
                      (item.kind === "icon" &&
                        preferences.profileIcon === item.id) ||
                      (item.kind === "banner" &&
                        preferences.banner === item.id) ||
                      (item.kind === "frame" && preferences.frame === item.id);
                    return (
                      <Card
                        key={item.id}
                        className={
                          "reward-card lift" + (have ? " owned" : " locked")
                        }
                      >
                        {item.image ? (
                          <Slot
                            name={"shop_" + item.kind + "_" + item.id}
                            size="320×180"
                            src={item.image}
                          />
                        ) : (
                          (RewardPreview({ item }) ?? (
                            <Slot
                              name={"shop_" + item.kind + "_" + item.id}
                              size="320×180"
                              src=""
                            />
                          ))
                        )}
                        <div className="row path-meta">
                          <span className="tag">{kinds[item.kind]}</span>
                          {fresh ? (
                            <span className="badge free">New</span>
                          ) : isBuyable(item) ? (
                            <span className="badge pro">{item.price} Gems</span>
                          ) : (
                            <span className="badge">Earn only</span>
                          )}
                        </div>
                        <h3>{item.title}</h3>
                        <p className="small">{item.description}</p>
                        {item.earn && !have && goal && (
                          <>
                            <p className="small">
                              {earnLabel(item.earn)} · {goal.value} /{" "}
                              {goal.target}
                            </p>
                            <Progress
                              value={goal.percent}
                              label={item.title + " progress"}
                            />
                          </>
                        )}
                        {item.kind === "trial" && !id ? (
                          <SignInLink className="button">
                            Sign in for a trial
                          </SignInLink>
                        ) : have && item.kind === "asset" ? (
                          <span className="small">
                            In your Create studio library ✓
                          </span>
                        ) : (
                          <Button
                            disabled={
                              busy ||
                              loading ||
                              equipped ||
                              (!(have && canEquip) &&
                                (!isBuyable(item) || state.gems < item.price))
                            }
                            onClick={() =>
                              void run(
                                () =>
                                  have && canEquip
                                    ? equip(item)
                                    : action("buy", item.id),
                                have && canEquip
                                  ? item.kind === "lesson" ||
                                    item.kind === "course"
                                    ? "Opened."
                                    : item.title + " equipped."
                                  : "Reward unlocked.",
                              )
                            }
                          >
                            {equipped
                              ? "Equipped ✓"
                              : have && canEquip
                                ? item.kind === "lesson"
                                  ? "Open lesson"
                                  : item.kind === "course"
                                    ? "Open course"
                                    : "Equip"
                                : item.kind === "freeze"
                                  ? "Buy freeze · " + have + " owned"
                                  : isBuyable(item)
                                    ? "Unlock with " + item.price + " Gems"
                                    : "Locked · " + earnLabel(item.earn!)}
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </section>
            );
          })}
          <section className="stack" aria-label="Course badges">
            <h3 className="shop-heading" id="course-badges">
              Course badges
            </h3>
            <p className="muted small">
              Finish every lesson in a course to earn its badge. Badges show on
              your profile and on the course card.
            </p>
            <div className="badge-shelf">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={"badge-tile" + (badge.done ? "" : " locked")}
                >
                  <CourseBadgeIcon badge={badge} />
                  <span className="small">{badge.title}</span>
                  <span className="muted small">
                    {badge.done
                      ? "Earned"
                      : badge.finished + " / " + badge.total}
                  </span>
                </div>
              ))}
            </div>
          </section>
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
