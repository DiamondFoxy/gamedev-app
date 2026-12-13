import { describe, expect, it } from "vitest";
import { checkCode, fileName } from "./model";
describe("Code Lab checks", () => {
  it("evaluates required Unity API tokens independently", () => {
    const result = checkCode(
      [
        { label: "body", token: "Rigidbody2D" },
        { label: "physics step", token: "FixedUpdate" },
      ],
      "Rigidbody2D body;",
    );
    expect(result).toEqual([
      { label: "body", passed: true },
      { label: "physics step", passed: false },
    ]);
  });
  it("selects the correct engine script extension", () =>
    expect(fileName("gdscript")).toBe("learning-lab.gd"));
});
