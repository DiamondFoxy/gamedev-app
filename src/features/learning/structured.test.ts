import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  applyOverride,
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
    expect(count("tutorial")).toBe(166);
    expect(count("chapter")).toBe(16);
    expect(count("glossary")).toBeGreaterThanOrEqual(40);
  });

  it("links step photos and videos to files in public/learning, with captions", () => {
    const files: string[] = [];
    for (const item of items) {
      if (item.what.image) files.push(item.what.image);
      for (const engine of engineIds) {
        if (item.where[engine].image) files.push(item.where[engine].image);
        const how = item.how[engine];
        for (const step of how.steps) {
          if (step.image) {
            files.push(step.image);
            // Every step photo is explained: numbered notes or outlined panels.
            expect(
              (step.caption?.length ?? 0) + (step.highlight?.length ?? 0) > 0 ||
                /\/learning\/(unity|unreal)\//.test(step.image),
              item.id,
            ).toBe(true);
          }
          for (const extra of step.more ?? []) {
            files.push(extra.image);
            expect(extra.caption.length, item.id).toBeGreaterThan(0);
          }
        }
        if (how.video) {
          files.push(how.video.src);
          if (how.video.poster) files.push(how.video.poster);
          expect(how.video.caption, item.id).not.toBe("");
        }
      }
    }
    expect(files.length).toBeGreaterThan(40);
    for (const file of new Set(files)) {
      expect(file).toMatch(/^\/learning\//);
      expect(existsSync(join("public", file)), file).toBe(true);
    }
  });

  it("fills the ① and ② picture of every item and engine", () => {
    for (const item of items) {
      expect(item.what.image, item.id + " what").not.toBe("");
      for (const engine of engineIds)
        expect(item.where[engine].image, item.id + " " + engine).not.toBe("");
    }
  });

  it("shows real Unity and Unreal screenshots with highlights inside the photo", () => {
    for (const item of items)
      for (const engine of ["unity", "unreal"] as const) {
        const where = item.where[engine];
        expect(where.image, item.id + " " + engine).not.toMatch(
          /^\/learning\/(where|art)\//,
        );
        for (const { label, box } of where.highlight ?? []) {
          const [x, y, w, h] = box;
          expect(label, item.id).not.toBe("");
          expect(x >= 0 && y >= 0 && w > 0 && h > 0, item.id).toBe(true);
          expect(x + w <= 100.5 && y + h <= 100.5, item.id + " " + label).toBe(
            true,
          );
        }
      }
  });

  it("keeps built-in pictures when an older feed sends empty ones", () => {
    const base = items.find((item) => item.id === "2d-4")!;
    const feed = structuredClone(base);
    feed.what.image = "";
    feed.where.unity.image = "";
    delete feed.where.unity.highlight;
    for (const step of feed.how.unreal.steps) step.image = "";
    const shown = applyOverride(base, { item: feed, "what/image": "" });
    expect(shown.what.image).toBe(base.what.image);
    expect(shown.where.unity.image).toBe(base.where.unity.image);
    expect(shown.how.unreal.steps.map((step) => step.image)).toEqual(
      base.how.unreal.steps.map((step) => step.image),
    );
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
