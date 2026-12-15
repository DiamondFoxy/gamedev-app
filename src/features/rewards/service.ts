import { useContent } from "../admin/local-data";
import { deviceStorage, registerProfileStore } from "../../lib/device-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useProgress } from "../learning/progress";
import data from "./defaults.json";
import {
  checkin,
  emptyRewards,
  dateKey,
  questProgress,
  type RewardConfig,
  type ShopItem,
  type RewardState,
} from "./model";
export const defaultRewards = data as RewardConfig;
const useGuestRewards = create<{
  state: RewardState;
  set: (state: RewardState) => void;
}>()(
  persist((set) => ({ state: emptyRewards, set: (state) => set({ state }) }), {
    name: "guest-rewards",
    storage: createJSONStorage(() => deviceStorage),
    skipHydration: true,
  }),
);
export const useRewardWallet = () => useGuestRewards((store) => store.state);
export function spendGuestGems(amount: number) {
  const current = useGuestRewards.getState();
  if (current.state.gems < amount)
    throw new Error("You need " + amount + " gems for this hint.");
  current.set({ ...current.state, gems: current.state.gems - amount });
}
export function giveGuestCheckReward(xp: number, gems: number) {
  const current = useGuestRewards.getState();
  current.set({
    ...current.state,
    xp: current.state.xp + xp,
    gems: current.state.gems + gems,
    earned_gems: (current.state.earned_gems ?? current.state.gems) + gems,
  });
}
export function awardGlossary(id: string) {
  const current = useGuestRewards.getState();
  const key = "glossary:" + id;
  if (current.state.claims.includes(key)) return;
  current.set({
    ...current.state,
    xp: current.state.xp + 5,
    gems: current.state.gems + 1,
    earned_gems: (current.state.earned_gems ?? current.state.gems) + 1,
    claimed_at: { ...current.state.claimed_at, [key]: dateKey(new Date()) },
    claims: [...current.state.claims, key],
  });
}
export function awardChapter(id: string, xp: number, gems: number) {
  const current = useGuestRewards.getState();
  const key = "chapter:" + id;
  if (current.state.claims.includes(key)) return false;
  const bonus = current.state.chapter_attempts?.[id] ? 1 : 1.5;
  xp = Math.floor(xp * bonus);
  gems = Math.floor(gems * bonus);
  current.set({
    ...current.state,
    xp: current.state.xp + xp,
    gems: current.state.gems + gems,
    earned_gems: (current.state.earned_gems ?? current.state.gems) + gems,
    claimed_at: { ...current.state.claimed_at, [key]: dateKey(new Date()) },
    claims: [...current.state.claims, key],
  });
  return { xp, gems };
}
/** Tutorial task rewards: claimed once, ×1.5 when the questions pass on the first try. */
export function awardTask(
  id: string,
  xp: number,
  gems: number,
  firstTry: boolean,
) {
  const current = useGuestRewards.getState();
  const key = "task:" + id;
  if (current.state.claims.includes(key)) return false;
  const bonus = firstTry ? 1.5 : 1;
  xp = Math.floor(xp * bonus);
  gems = Math.floor(gems * bonus);
  current.set({
    ...current.state,
    xp: current.state.xp + xp,
    gems: current.state.gems + gems,
    earned_gems: (current.state.earned_gems ?? current.state.gems) + gems,
    claimed_at: { ...current.state.claimed_at, [key]: dateKey(new Date()) },
    claims: [...current.state.claims, key],
  });
  return { xp, gems };
}
/** Adds earned reward items to the inventory so they stay unlocked. */
export function grantEarned(ids: string[]) {
  const current = useGuestRewards.getState();
  const fresh = ids.filter((id) => !(current.state.inventory[id] > 0));
  if (!fresh.length) return;
  const today = dateKey(new Date());
  current.set({
    ...current.state,
    inventory: {
      ...current.state.inventory,
      ...Object.fromEntries(fresh.map((id) => [id, 1])),
    },
    claimed_at: {
      ...current.state.claimed_at,
      ...Object.fromEntries(fresh.map((id) => ["earned:" + id, today])),
    },
  });
}
export function recordChapterAttempt(id: string) {
  const current = useGuestRewards.getState();
  const attempts = current.state.chapter_attempts ?? {};
  current.set({
    ...current.state,
    chapter_attempts: { ...attempts, [id]: (attempts[id] ?? 0) + 1 },
  });
}
/** A published shop keeps its own items, and gains items added in app updates. */
export function withDefaultItems(shop: unknown): ShopItem[] {
  if (!Array.isArray(shop)) return defaultRewards.shop;
  const rows = shop as ShopItem[];
  const ids = new Set(rows.map((item) => item.id));
  return [...rows, ...defaultRewards.shop.filter((item) => !ids.has(item.id))];
}
export function useRewards() {
  const { activities } = useProgress();
  const guest = useGuestRewards();
  const published = useContent().data?.content.rewards;
  const config: RewardConfig = {
    ...defaultRewards,
    ...published,
    rules: {
      ...defaultRewards.rules,
      ...((published?.rules as Partial<RewardConfig["rules"]>) ?? {}),
    },
    shop: withDefaultItems(published?.shop),
  };
  const events = Object.values(activities);
  const state = {
    ...guest.state,
    xp: events.reduce(
      (sum, event) =>
        sum +
        {
          step: config.rules.step_xp,
          quiz: config.rules.quiz_xp,
          complete: config.rules.complete_xp,
        }[event.kind],
      guest.state.xp,
    ),
  };
  const quests = config.quests.map((quest) =>
    questProgress(quest, events, new Date()),
  );
  async function action(action: "checkin" | "quest" | "buy", item?: string) {
    const current = useGuestRewards.getState().state;
    if (action === "checkin") {
      guest.set(
        checkin(
          current,
          new Date(),
          config.rules,
          config.shop.find((i) => i.kind === "freeze")?.id,
        ),
      );
      return;
    }
    if (action === "quest") {
      const q = config.quests.find((q) => q.id === item);
      if (!q) throw new Error("Quest unavailable.");
      const quest = questProgress(q, events, new Date());
      if (quest.progress < quest.target || current.claims.includes(quest.key))
        throw new Error("Quest cannot be claimed yet.");
      guest.set({
        ...current,
        gems: current.gems + quest.gems,
        earned_gems: (current.earned_gems ?? current.gems) + quest.gems,
        claimed_at: { ...current.claimed_at, [quest.key]: dateKey(new Date()) },
        claims: [...current.claims, quest.key],
      });
      return;
    }
    const product = config.shop.find((p) => p.id === item);
    if (!product || product.kind === "trial")
      throw new Error(
        "Online Creator Tier trials are unavailable in the offline edition.",
      );
    const quantity = current.inventory[product.id] ?? 0;
    if (
      product.price <= 0 ||
      current.gems < product.price ||
      (quantity && product.kind !== "freeze")
    )
      throw new Error("This item cannot be purchased.");
    guest.set({
      ...current,
      gems: current.gems - product.price,
      inventory: { ...current.inventory, [product.id]: quantity + 1 },
    });
  }
  return {
    state,
    config,
    quests,
    events,
    action,
    error: false,
    loading: false,
  };
}
export async function bonusLesson(
  id: string,
  config: RewardConfig = defaultRewards,
) {
  return config.shop.find((item) => item.id === id)?.content ?? "";
}

registerProfileStore(
  () => useGuestRewards.setState(useGuestRewards.getInitialState(), true),
  () => useGuestRewards.persist.rehydrate(),
);
