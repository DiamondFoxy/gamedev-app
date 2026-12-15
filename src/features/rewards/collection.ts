import type { ShopItem } from "./model";

/** What a reward item can be earned by, besides buying it with gems. */
export type EarnBy = "level" | "streak" | "tasks" | "courses" | "terms";
export interface Earn {
  by: EarnBy;
  at: number;
}
export interface Stats {
  level: number;
  streak: number;
  tasks: number;
  courses: number;
  terms: number;
}
export const emptyStats: Stats = {
  level: 1,
  streak: 0,
  tasks: 0,
  courses: 0,
  terms: 0,
};

export function earnLabel(earn: Earn) {
  const n = earn.at;
  switch (earn.by) {
    case "level":
      return "Reach level " + n;
    case "streak":
      return "Keep a " + n + "-day check-in streak";
    case "tasks":
      return "Pass " + n + " tutorial " + (n === 1 ? "task" : "tasks");
    case "courses":
      return n === 1 ? "Finish a course" : "Finish " + n + " courses";
    case "terms":
      return "Learn " + n + " glossary " + (n === 1 ? "term" : "terms");
  }
}

export const isEarned = (item: ShopItem, stats: Stats) =>
  Boolean(item.earn && stats[item.earn.by] >= item.earn.at);

/** Items with no price can only be earned. */
export const isBuyable = (item: ShopItem) => item.price > 0;

export function earnProgress(item: ShopItem, stats: Stats) {
  if (!item.earn) return undefined;
  const value = Math.min(stats[item.earn.by], item.earn.at);
  return { value, target: item.earn.at, percent: (100 * value) / item.earn.at };
}

/** Items that are newly earned and not yet in the inventory. */
export function newlyEarned(
  shop: ShopItem[],
  inventory: Record<string, number>,
  stats: Stats,
) {
  return shop.filter(
    (item) => !(inventory[item.id] > 0) && isEarned(item, stats),
  );
}

/** Inventory plus everything the learner has earned. */
export function ownedItems(
  shop: ShopItem[],
  inventory: Record<string, number>,
  stats: Stats,
) {
  const owned = { ...inventory };
  for (const item of newlyEarned(shop, inventory, stats)) owned[item.id] = 1;
  return owned;
}

/** The shop item that unlocks a gem-only course. */
export const courseItemId = (path: string) => "course-" + path;
/** Gem courses stay locked on every plan until bought; admins can always open them. */
export function courseLocked(
  path: { id: string; reward?: boolean } | undefined,
  owned: Record<string, number>,
  role: string,
) {
  return Boolean(
    path?.reward && role !== "admin" && !(owned[courseItemId(path.id)] > 0),
  );
}
export type CourseBadge = {
  id: string;
  title: string;
  done: boolean;
  finished: number;
  total: number;
  color: string;
};
const badgeColors = [
  "#fdcb6e",
  "#00cec9",
  "#a29bfe",
  "#ff7675",
  "#55efc4",
  "#74b9ff",
  "#fd79a8",
  "#e17055",
];
/** One badge per course; finishing every lesson earns it. */
export function courseBadges(
  paths: { id: string; title: string; lessons: { id: string }[] }[],
  finished: (lesson: string) => boolean,
): CourseBadge[] {
  return paths.map((path, index) => {
    const count = path.lessons.filter((lesson) => finished(lesson.id)).length;
    return {
      id: path.id,
      title: path.title,
      done: path.lessons.length > 0 && count === path.lessons.length,
      finished: count,
      total: path.lessons.length,
      color: badgeColors[index % badgeColors.length],
    };
  });
}

export const kindLabels = {
  course: "Gem Course",
  theme: "Theme",
  icon: "Profile Icon",
  frame: "Avatar Frame",
  banner: "Profile Banner",
  asset: "Studio Pack",
  lesson: "Bonus Lesson",
  badge: "Badge",
  freeze: "Streak Freeze",
  trial: "Creator Tier Trial",
} as const;
export const shopSections = [
  ["course", "Gem courses"],
  ["theme", "Themes"],
  ["icon", "Profile icons"],
  ["frame", "Avatar frames"],
  ["banner", "Profile banners"],
  ["asset", "Create studio packs"],
  ["lesson", "Bonus lessons"],
  ["badge", "Badges"],
  ["freeze", "Streak protection"],
  ["trial", "Trials"],
] as const;
