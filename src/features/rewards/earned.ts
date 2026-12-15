import { useEffect, useMemo } from "react";
import { useCatalog } from "../learning/catalog";
import { activityKey, useProgress } from "../learning/progress";
import {
  learningIndex,
  useLearningResults,
} from "../learning/structured-content";
import {
  courseBadges,
  courseLocked,
  newlyEarned,
  ownedItems,
  type Stats,
} from "./collection";
import { grantEarned, useRewards } from "./service";
import { useEntitlementRole } from "../pro/entitlement";

const glossary = new Set(
  learningIndex
    .filter((entry) => entry.kind === "glossary")
    .map((entry) => entry.id),
);

/** The learner's progress numbers that reward items are earned by. */
export function useRewardStats() {
  const { state, config } = useRewards();
  const { activities } = useProgress();
  const results = useLearningResults((store) => store.items);
  const catalog = useCatalog();
  const badges = useMemo(
    () =>
      courseBadges(catalog.data?.paths ?? [], (lesson) =>
        Boolean(
          activities[activityKey({ lesson, kind: "complete", index: 0 })],
        ),
      ),
    [catalog.data, activities],
  );
  const stats: Stats = useMemo(() => {
    const passed = Object.entries(results).filter(([, r]) => r.passed);
    return {
      level: 1 + Math.floor(state.xp / (config.rules.level_xp || 100)),
      streak: state.streak,
      tasks: passed.filter(([id]) => !glossary.has(id)).length,
      terms: passed.filter(([id]) => glossary.has(id)).length,
      courses: badges.filter((badge) => badge.done).length,
    };
  }, [results, state.xp, state.streak, config.rules.level_xp, badges]);
  return { stats, badges };
}

/** Inventory plus earned items: use this to decide what is unlocked. */
export function useOwnedRewards() {
  const { state, config } = useRewards();
  const { stats, badges } = useRewardStats();
  const owned = useMemo(
    () => ownedItems(config.shop, state.inventory, stats),
    [config.shop, state.inventory, stats],
  );
  return { owned, stats, badges, config, state };
}

/** Keeps earned items once earned, even if a streak later resets. */
export function useGrantEarned() {
  const { state, config } = useRewards();
  const { stats } = useRewardStats();
  const fresh = newlyEarned(config.shop, state.inventory, stats)
    .map((item) => item.id)
    .join(",");
  useEffect(() => {
    if (fresh) grantEarned(fresh.split(","));
  }, [fresh]);
}

/** Returns whether a gem-only course is still locked for this learner. */
export function useCourseLock() {
  const role = useEntitlementRole();
  const { owned } = useOwnedRewards();
  return (path?: { id: string; reward?: boolean }) =>
    courseLocked(path, owned, role);
}
