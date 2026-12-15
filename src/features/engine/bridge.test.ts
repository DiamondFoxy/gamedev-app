import { describe, expect, it } from "vitest";
import { bridgeSnapshot, engineTask } from "./bridge-snapshot";
import type { StructuredItem } from "../learning/structured";
import contentIndex from "../../../content/learning/index.json";

const where = (name: string, verified = true) => ({
  available: true,
  name,
  breadcrumb: [["Hierarchy", "Right-click", "2D Object"], ["Inspector"]],
  panel: "Inspector",
  image: "",
  notes: "",
  verified,
});
const how = (action: string) => ({
  steps: [
    {
      action,
      where: "Inspector",
      code: { lang: "csharp" as const, text: "x();" },
    },
    { action: "Press Play", where: "Toolbar", see: "The player lands" },
  ],
  check: "The square stops on the ground",
  mistakes: [{ problem: "Falls through", fix: "Add a collider" }],
});
const item = {
  id: "unity-2d-starter-path-1-s1",
  kind: "tutorial",
  title: "Try it",
  parent: "unity-2d-starter-path-1",
  order: 1,
  what: {
    goal: "Make a player land",
    why: "Physics",
    result: "A landing square",
    image: "",
    difficulty: "Beginner",
    minutes: 7,
    reward: { xp: 15, gems: 2 },
    prerequisites: [],
  },
  where: {
    visual: where("Collider"),
    unity: where("Box Collider 2D", false),
    unreal: where("Box Collision"),
    godot: where("CollisionShape2D"),
  },
  how: {
    visual: how("Add a collider"),
    unity: how("Add Box Collider 2D"),
    unreal: how("Add Box Collision"),
    godot: how("Add CollisionShape2D"),
  },
  questions: [],
  links: [],
} as StructuredItem;

describe("engine bridge snapshot", () => {
  it("flattens one engine's where and how with ticked steps", () => {
    const task = engineTask(item, "unity", {
      checked: { unity: [1], unreal: [0] },
      done: false,
      passed: false,
    });
    expect(task.name).toBe("Box Collider 2D");
    expect(task.trails).toEqual([
      "Hierarchy ▸ Right-click ▸ 2D Object",
      "Inspector",
    ]);
    expect(task.unverified).toBe(true);
    expect(task.steps.map((step) => step.checked)).toEqual([false, true]);
    expect(task.steps[0]).toMatchObject({
      text: "Add Box Collider 2D",
      code: "x();",
    });
    expect(task.mistakes[0].fix).toBe("Add a collider");
  });

  it("sends tasks only to plans that include the plugin and counts progress", () => {
    const first = (contentIndex as { id: string; kind: string }[]).find(
      (entry) => entry.kind !== "glossary",
    )!;
    const base = {
      name: "Ada",
      plan: "Learner Plus",
      level: 2,
      xp: 120,
      gems: 4,
      results: {
        [first.id]: {
          checked: {},
          done: true,
          passed: true,
        },
      },
      item,
    };
    const allowed = bridgeSnapshot({ ...base, allowed: true });
    expect(Object.keys(allowed.tasks)).toEqual(["unity", "unreal"]);
    expect(allowed.progress.tasksPassed).toBe(1);
    expect(allowed.progress.tasksTotal).toBe(182);
    expect(allowed.progress.termsTotal).toBe(49);
    const locked = bridgeSnapshot({ ...base, allowed: false });
    expect(locked.tasks).toEqual({});
    expect(locked.learner.allowed).toBe(false);
  });
});
