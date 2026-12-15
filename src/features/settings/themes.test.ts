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

it("mixes theme slices and finds where each slice came from", async () => {
  const { mixSlice, sliceSource } = await import("./themes");
  const [first, second] = presets;
  const mixed = mixSlice(first.colors, "surfaces", second.colors);
  expect(mixed.background).toBe(second.colors.background);
  expect(mixed.cards).toBe(second.colors.cards);
  expect(mixed.primary).toBe(first.colors.primary);
  expect(sliceSource(mixed, "surfaces", presets)).toBe(second.id);
  expect(sliceSource(mixed, "accents", presets)).toBe(first.id);
  expect(
    sliceSource({ ...mixed, text: "#123456" }, "text", presets),
  ).toBeUndefined();
});
