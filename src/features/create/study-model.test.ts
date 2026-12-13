import { expect, test } from "vitest";
import { scoreSus, validStudyRecord } from "./study-model";
import { reportLines } from "./study-report";

test("SUS uses alternating positive and negative scoring", () => {
  expect(scoreSus([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100);
  expect(scoreSus([1, 5, 1, 5, 1, 5, 1, 5, 1, 5])).toBe(0);
});

test("demo and missing consent cannot produce study records or reports", () => {
  expect(validStudyRecord({ demo: true, consent: true })).toBe(false);
  expect(validStudyRecord({ demo: false, consent: false })).toBe(false);
  expect(() => reportLines([])).toThrow(
    "five distinct consented tester sessions",
  );
});
