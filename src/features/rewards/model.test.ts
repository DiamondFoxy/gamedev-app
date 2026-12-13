import { describe, expect, it } from "vitest";
import { boundaries, checkin, emptyRewards } from "./model";
import { canRead } from "../learning/model";
const rules = {
  id: "main",
  check_in: [10, 15, 20, 25, 30, 35, 75],
  step_xp: 5,
  quiz_xp: 10,
  complete_xp: 25,
  level_xp: 100,
};
describe("rewards", () => {
  it("rejects a second claim on the same UTC date", () => {
    const first = checkin(emptyRewards, new Date("2026-12-04T00:00Z"), rules);
    expect(first.gems).toBe(10);
    expect(() => checkin(first, new Date("2026-12-04T23:59Z"), rules)).toThrow(
      "Already checked",
    );
  });
  it("uses one freeze after one missed day and awards the seventh-day chest", () => {
    const state = {
      ...emptyRewards,
      streak: 6,
      last_checkin: "2026-12-02",
      inventory: { freeze: 1 },
    };
    const next = checkin(state, new Date("2026-12-04T12:00Z"), rules);
    expect(next).toMatchObject({
      gems: 75,
      streak: 7,
      inventory: { freeze: 0 },
    });
  });
  it("uses UTC Monday and UTC calendar month resets", () => {
    const now = new Date("2027-01-01T23:40Z");
    expect(boundaries("weekly", now).start.toISOString()).toBe(
      "2026-12-28T00:00:00.000Z",
    );
    expect(boundaries("monthly", now).end.toISOString()).toBe(
      "2027-02-01T00:00:00.000Z",
    );
  });
});
describe("content access", () => {
  it("allows Free for every role and Creator Tier for entitled roles", () => {
    expect(
      ["guest", "free", "pro", "admin"].filter((role) =>
        canRead(role as Parameters<typeof canRead>[0], false),
      ),
    ).toHaveLength(4);
    expect(canRead("guest", true)).toBe(false);
    expect(canRead("free", true)).toBe(false);
    expect(canRead("pro", true)).toBe(true);
    expect(canRead("admin", true)).toBe(true);
  });
});
