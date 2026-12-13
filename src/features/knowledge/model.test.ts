import { describe, expect, it } from "vitest";
import { evaluate, passesFinal, scores, type Question } from "./model";
const question = {
  id: "step",
  lesson_id: "test",
  lab_id: null,
  scope: "step",
  step_index: 0,
  position: 0,
  topic: "Unity",
  question_type: "code",
  prompt: "Fill",
  options: [],
  answer: "x = 2",
} satisfies Question;
describe("knowledge checks", () => {
  it("normalizes code whitespace without changing case", () => {
    expect(evaluate(question, " x  = 2 ")).toBe(true);
    expect(evaluate(question, "X = 2")).toBe(false);
  });
  it("requires the exact order", () => {
    expect(
      evaluate(
        { ...question, question_type: "order", answer: ["plan", "test"] },
        ["test", "plan"],
      ),
    ).toBe(false);
  });
  it("requires seventy percent and a valid final quiz length", () => {
    expect(passesFinal(3, 2)).toBe(false);
    expect(passesFinal(4, 3)).toBe(true);
    expect(passesFinal(5, 3)).toBe(false);
    expect(passesFinal(2, 2)).toBe(false);
  });
  it("lists the weakest groups first", () => {
    expect(
      scores(
        [
          { topic: "B", path: null, first_try_correct: true },
          { topic: "A", path: null, first_try_correct: false },
        ],
        "topic",
      ).map((x) => x.label),
    ).toEqual(["A", "B"]);
  });
});
