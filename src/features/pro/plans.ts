import type { Role } from "../learning/model";

/**
 * What each paid tier unlocks. Learner Plus is the weekly tier: advanced
 * paths, the Code Lab and the engine plugins. Creator Tier adds the rest.
 */
export type PlanFeature =
  | "advancedPaths"
  | "codeLab"
  | "enginePlugin"
  | "starterProjects"
  | "unlimitedProjects"
  | "appearance"
  | "certificates";

const plus: readonly PlanFeature[] = [
  "advancedPaths",
  "codeLab",
  "enginePlugin",
];

export function hasFeature(role: Role, feature: PlanFeature) {
  if (role === "pro" || role === "admin") return true;
  return role === "plus" && plus.includes(feature);
}

export function planName(role: Role) {
  return role === "admin"
    ? "Admin"
    : role === "pro"
      ? "Creator Tier"
      : role === "plus"
        ? "Learner Plus"
        : role === "guest"
          ? "Guest"
          : "Free";
}
