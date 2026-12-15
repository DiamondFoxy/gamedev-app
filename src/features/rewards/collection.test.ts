import { expect, it } from "vitest";
import data from "./defaults.json";
import type { RewardConfig } from "./model";
import {
  courseBadges,
  earnLabel,
  emptyStats,
  isBuyable,
  kindLabels,
  newlyEarned,
  ownedItems,
} from "./collection";
import { presets } from "../settings/themes";

const shop = (data as RewardConfig).shop;

it("gives every reward a known type and either a price or a goal", () => {
  expect(new Set(shop.map((item) => item.id)).size).toBe(shop.length);
  for (const item of shop) {
    expect(Object.keys(kindLabels)).toContain(item.kind);
    expect(isBuyable(item) || Boolean(item.earn)).toBe(true);
  }
  for (const kind of ["icon", "banner", "asset", "lesson", "theme", "frame"])
    expect(shop.filter((item) => item.kind === kind).length).toBeGreaterThan(2);
});

it("backs every theme reward with a theme and every pack with assets", () => {
  for (const item of shop.filter((row) => row.kind === "theme"))
    if (!["neon", "retro"].includes(item.id))
      expect(presets.some((theme) => theme.reward === item.id)).toBe(true);
  for (const item of shop.filter((row) => row.kind === "asset"))
    expect(item.assets?.length).toBeGreaterThan(0);
  for (const item of shop.filter((row) => row.kind === "lesson"))
    expect(item.content?.length).toBeGreaterThan(80);
});

it("earns items from progress without buying them", () => {
  const stats = { ...emptyStats, level: 4, streak: 7, tasks: 12 };
  const earned = newlyEarned(shop, {}, stats).map((item) => item.id);
  expect(earned).toEqual(
    expect.arrayContaining([
      "icon-controller",
      "icon-rocket",
      "lava-forge",
      "mint-pixel",
      "pack-crystal",
      "pack-royal",
    ]),
  );
  expect(earned).not.toContain("royal-gold");
  expect(newlyEarned(shop, { "icon-rocket": 1 }, stats)).not.toContainEqual(
    expect.objectContaining({ id: "icon-rocket" }),
  );
  expect(ownedItems(shop, { neon: 1 }, stats)).toMatchObject({
    neon: 1,
    "mint-pixel": 1,
  });
  expect(earnLabel({ by: "courses", at: 1 })).toBe("Finish a course");
  expect(earnLabel({ by: "streak", at: 7 })).toBe(
    "Keep a 7-day check-in streak",
  );
});

it("awards a course badge only when every lesson is finished", () => {
  const paths = [
    { id: "a", title: "A", lessons: [{ id: "1" }, { id: "2" }] },
    { id: "b", title: "B", lessons: [{ id: "3" }] },
    { id: "c", title: "C", lessons: [] },
  ];
  const badges = courseBadges(paths, (id) => id !== "2");
  expect(badges.map((badge) => badge.done)).toEqual([false, true, false]);
  expect(badges[0]).toMatchObject({ finished: 1, total: 2 });
});

it("sells exactly one gem item per gem course and keeps it locked until bought", async () => {
  const { courseItemId, courseLocked } = await import("./collection");
  const catalog = (await import("../learning/device-data.json")).default as {
    paths: { id: string; reward?: boolean; lessons: unknown[] }[];
  };
  const gemCourses = catalog.paths.filter((path) => path.reward);
  expect(gemCourses.length).toBeGreaterThanOrEqual(5);
  const courseItems = shop.filter((item) => item.kind === "course");
  expect(courseItems.map((item) => item.id).sort()).toEqual(
    gemCourses.map((path) => courseItemId(path.id)).sort(),
  );
  for (const item of courseItems) expect(item.price).toBeGreaterThan(0);
  const path = gemCourses[0];
  expect(courseLocked(path, {}, "pro")).toBe(true);
  expect(courseLocked(path, {}, "admin")).toBe(false);
  expect(courseLocked(path, { [courseItemId(path.id)]: 1 }, "free")).toBe(
    false,
  );
  expect(courseLocked({ id: "unity-2d-starter-path" }, {}, "free")).toBe(false);
});
