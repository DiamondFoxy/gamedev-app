import { expect, it } from "vitest";
import {
  availableTheme,
  customTheme,
  failures,
  midnight,
  presets,
  ratio,
} from "./themes";
it("offers four Free presets and separate gem-shop themes", () => {
  expect(presets.filter((theme) => theme.free)).toHaveLength(4);
  const neon = presets.find((theme) => theme.id === "cyber-neon")!;
  expect(availableTheme(neon, false, {})).toBe(false);
  expect(availableTheme(neon, false, { neon: 1 })).toBe(true);
  expect(availableTheme(neon, true, {})).toBe(true);
});
it("checks contrast and validates imported colors", () => {
  expect(ratio("#ffffff", "#000000")).toBeCloseTo(21);
  expect(failures({ ...midnight, text: midnight.background })).toContain(
    "text on background · 1.00:1",
  );
  expect(() =>
    customTheme({
      name: "Bad",
      colors: { ...midnight, text: "url(https://example.invalid)" },
    }),
  ).toThrow();
});
