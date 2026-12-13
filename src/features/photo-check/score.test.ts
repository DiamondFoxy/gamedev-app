import { expect, test } from "vitest";
import { photoSize, scorePhoto } from "./score";

const reference = Array.from({ length: photoSize ** 2 }, (_, i) => {
  const x = i % photoSize,
    y = Math.floor(i / photoSize);
  return x < 9 ? 30 : y % 6 === 0 ? 215 : 75;
});
const input = {
  references: [reference],
  requiredWords: ["Rigidbody2D", "Gravity Scale"],
  text: "Rigidbody2D  Gravity Scale",
};
test("matching image and recognized words pass", () => {
  expect(scorePhoto({ ...input, pixels: reference })).toMatchObject({
    score: 100,
    passed: true,
  });
});
test("wrong image and missing words fail", () => {
  expect(
    scorePhoto({
      ...input,
      pixels: reference.map((value) => 255 - value),
      text: "Other panel",
    }),
  ).toMatchObject({ passed: false });
});
test("blank image scores zero even if text is supplied", () => {
  expect(
    scorePhoto({ ...input, pixels: reference.map(() => 255) }),
  ).toMatchObject({ score: 0, passed: false, blank: true });
});
