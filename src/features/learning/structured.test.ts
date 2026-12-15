import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  engineIds,
  itemProblems,
  passed,
  requiredCorrect,
  shuffled,
  type StructuredItem,
} from "./structured";

const root = "content/learning";
const items = ["tutorials", "chapters", "glossary"].flatMap((folder) =>
  readdirSync(join(root, folder)).map(
    (name) =>
      JSON.parse(
        readFileSync(join(root, folder, name), "utf8"),
      ) as StructuredItem,
  ),
);

describe("structured learning content", () => {
  it("covers every tutorial task, chapter step and at least 40 glossary terms", () => {
    const count = (kind: string) =>
      items.filter((item) => item.kind === kind).length;
    expect(count("tutorial")).toBe(136);
    expect(count("chapter")).toBe(16);
    expect(count("glossary")).toBeGreaterThanOrEqual(40);
  });

  it("gives every item all four sections and every engine tab", () => {
    for (const item of items) {
      expect(itemProblems(item), item.id).toEqual([]);
      for (const engine of engineIds) {
        expect(item.where[engine].breadcrumb.length, item.id).toBeGreaterThan(
          0,
        );
        if (!item.where[engine].available)
          expect(item.where[engine].notes, item.id).not.toBe("");
      }
    }
  });

  it("asks a location question in every question set", () => {
    for (const item of items)
      expect(
        item.questions.filter((question) => question.type === "location"),
        item.id,
      ).not.toHaveLength(0);
  });

  it("reports a missing section", () => {
    const broken = structuredClone(items[0]);
    broken.where.godot.breadcrumb = [];
    broken.how.unity.steps = broken.how.unity.steps.slice(0, 1);
    broken.questions = broken.questions.slice(0, 2);
    expect(itemProblems(broken)).toEqual(
      expect.arrayContaining([
        "② godot has no location breadcrumb",
        "③ unity needs 2–12 steps",
        "④ needs 3 questions",
      ]),
    );
  });
});

describe("question rules", () => {
  it("passes with 2 of 3 and needs both glossary answers", () => {
    expect(requiredCorrect(3)).toBe(2);
    expect(passed(2, 3)).toBe(true);
    expect(passed(1, 3)).toBe(false);
    expect(passed(1, 2)).toBe(false);
    expect(passed(2, 2)).toBe(true);
  });

  it("shuffles order questions the same way every time and never in order", () => {
    const steps = ["a", "b", "c", "d"];
    expect(shuffled(steps, "seed")).toEqual(shuffled(steps, "seed"));
    expect(shuffled(steps, "seed")).not.toEqual(steps);
    expect([...shuffled(steps, "other")].sort()).toEqual(steps);
  });
});
