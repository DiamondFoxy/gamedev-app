import { describe, expect, it } from "vitest";
import { canRead } from "../learning/model";
import { hasFeature, planName } from "./plans";

describe("plans", () => {
  it("gives Learner Plus advanced paths, Code Lab and the engine plugin only", () => {
    expect(canRead("plus", true)).toBe(true);
    expect(hasFeature("plus", "advancedPaths")).toBe(true);
    expect(hasFeature("plus", "codeLab")).toBe(true);
    expect(hasFeature("plus", "enginePlugin")).toBe(true);
    expect(hasFeature("plus", "starterProjects")).toBe(false);
    expect(hasFeature("plus", "unlimitedProjects")).toBe(false);
    expect(hasFeature("plus", "appearance")).toBe(false);
    expect(hasFeature("plus", "certificates")).toBe(false);
  });

  it("keeps everything for Creator Tier and admins and nothing for free", () => {
    for (const feature of ["starterProjects", "enginePlugin"] as const) {
      expect(hasFeature("pro", feature)).toBe(true);
      expect(hasFeature("admin", feature)).toBe(true);
      expect(hasFeature("free", feature)).toBe(false);
      expect(hasFeature("guest", feature)).toBe(false);
    }
    expect(canRead("free", true)).toBe(false);
    expect(planName("plus")).toBe("Learner Plus");
  });
});
