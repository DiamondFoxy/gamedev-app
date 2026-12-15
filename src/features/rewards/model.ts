export type Kind = "step" | "quiz" | "complete";
export type Period = "daily" | "weekly" | "monthly";
import type { Earn } from "./collection";
export type ShopKind =
  | "course"
  | "theme"
  | "icon"
  | "badge"
  | "frame"
  | "banner"
  | "asset"
  | "lesson"
  | "freeze"
  | "trial";
export type StudioAsset = {
  kind: "Coin" | "Gem" | "Tile";
  name: string;
  color: string;
};
export interface Quest {
  id: string;
  title: string;
  period: Period;
  kind: Kind;
  target: number;
  gems: number;
}
export interface ShopItem {
  id: string;
  title: string;
  description: string;
  kind: ShopKind;
  price: number;
  image: string;
  content?: string;
  /** Earned automatically when the learner reaches this goal. */
  earn?: Earn;
  /** Profile icon: a lucide icon name. */
  icon?: string;
  /** Profile icon or banner colours. */
  colors?: string[];
  /** Create studio pack contents. */
  assets?: StudioAsset[];
}
export interface RewardRules {
  id: string;
  check_in: number[];
  step_xp: number;
  quiz_xp: number;
  complete_xp: number;
  level_xp: number;
}
export interface RewardConfig {
  rules: RewardRules;
  quests: Quest[];
  shop: ShopItem[];
  achievements: { id: string; title: string; kind: Kind; target: number }[];
}
export interface RewardState {
  xp: number;
  gems: number;
  streak: number;
  last_checkin: string | null;
  trial_at: string | null;
  claims: string[];
  claimed_at?: Record<string, string>;
  earned_gems?: number;
  chapter_attempts?: Record<string, number>;
  inventory: Record<string, number>;
}
export const emptyRewards: RewardState = {
  xp: 0,
  gems: 0,
  streak: 0,
  last_checkin: null,
  trial_at: null,
  claims: [],
  inventory: {},
};
export const dateKey = (date: Date) => date.toISOString().slice(0, 10);
export function boundaries(period: Period, now: Date) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  if (period === "weekly")
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  if (period === "monthly") start.setUTCDate(1);
  const end = new Date(start);
  if (period === "monthly") end.setUTCMonth(end.getUTCMonth() + 1);
  else end.setUTCDate(end.getUTCDate() + (period === "weekly" ? 7 : 1));
  return { start, end };
}
export function checkin(
  state: RewardState,
  now: Date,
  rules: RewardRules,
  freezeId = "freeze",
) {
  const today = dateKey(now);
  const gap = state.last_checkin
    ? (Date.parse(today) - Date.parse(state.last_checkin)) / 86400000
    : Infinity;
  if (gap <= 0) throw new Error("Already checked in today.");
  const freezes = state.inventory[freezeId] ?? 0;
  const used = gap > 1 && gap - 1 <= freezes ? gap - 1 : 0;
  const streak = gap === 1 || used > 0 ? state.streak + 1 : 1;
  const amount = rules.check_in[(streak - 1) % 7];
  return {
    ...state,
    gems: state.gems + amount,
    earned_gems: (state.earned_gems ?? state.gems) + amount,
    streak,
    last_checkin: today,
    claims: [...state.claims, "checkin:" + today],
    inventory: used
      ? { ...state.inventory, [freezeId]: freezes - used }
      : state.inventory,
  };
}
export function questProgress(
  quest: Quest,
  events: { kind: Kind; created_at?: string }[],
  now: Date,
) {
  const { start, end } = boundaries(quest.period, now);
  const progress = events.filter(
    (e) =>
      e.kind === quest.kind &&
      e.created_at &&
      Date.parse(e.created_at) >= +start &&
      Date.parse(e.created_at) <= +now,
  ).length;
  return {
    ...quest,
    progress,
    end,
    key: "quest:" + quest.id + ":" + dateKey(start),
  };
}
export function countdown(end: Date, now: Date) {
  const minutes = Math.max(0, Math.ceil((+end - +now) / 60000));
  const d = Math.floor(minutes / 1440),
    h = Math.floor(minutes / 60) % 24,
    m = minutes % 60;
  return [d ? d + "d" : "", h ? h + "h" : "", m + "m"]
    .filter(Boolean)
    .join(" ");
}
