import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const references = [
  ["home", "/", "Welcome to"],
  ["learning-paths", "/paths", "Learning Paths"],
  ["glossary", "/glossary", "Game Dev Glossary"],
  ["engine-connect", "/engine", "Engine Connect"],
  ["rewards", "/rewards", "Rewards & Gem Shop"],
  ["pricing", "/pro", "Simple, Friendly Pricing"],
  ["settings", "/settings", "Settings"],
  ["admin-original", "/admin", "Admin"],
] as const;
for (const [name, route, title] of references) {
  test("reference " + name, async ({ page }) => {
    const reference = readFileSync(
      new URL("../design/reference/" + name + ".png", import.meta.url),
    );
    await page.setViewportSize({
      width: reference.readUInt32BE(16),
      height: reference.readUInt32BE(20),
    });
    await page.goto("/#" + route);
    await expect(
      page.getByRole("heading", { name: new RegExp(title) }).first(),
    ).toBeVisible();
    if (name === "home")
      await expect(
        page.getByRole("heading", { name: "Featured Learning Paths" }),
      ).toBeVisible();
    if (name === "learning-paths")
      await expect(
        page.getByRole("heading", { name: "All Available Lessons" }),
      ).toBeVisible();
    if (name === "glossary")
      await expect(page.locator(".glossary-grid .card").first()).toBeVisible();
    if (name === "admin-original") {
      // The reference itself contains an empty content area. Keep the raw comparison so it records the deliberate divergence.
      await expect(
        page.getByText("Administrator access required."),
      ).toBeVisible();
    }
    await page.evaluate(() => document.fonts.ready);
    const actual = await page.screenshot({
      animations: "disabled",
      caret: "hide",
    });
    expect(actual).toMatchSnapshot(name + ".png", {
      maxDiffPixelRatio: 0.02,
      threshold: 0.2,
    });
  });
}
