import { expect, test } from "@playwright/test";

test("Figma Studio appearance opens the learning workspace and searches the catalog", async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("app-preferences")) {
      localStorage.setItem(
        "app-preferences",
        JSON.stringify({
          state: {
            preferences: {
              theme: "studio",
              scale: 100,
              density: "comfortable",
              accent: "#6c5ce7",
              fontSize: 16,
              codeTheme: "dark",
              frame: "none",
              badge: "",
              sidebar: [],
              widgets: [],
              language: "en",
              surface: "",
              pinned: [],
            },
          },
          version: 0,
        }),
      );
    }
  });
  await page.goto("/#/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "studio");
  await expect(
    page.getByRole("heading", { name: "Your momentum" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Your next steps" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Resume lesson" }),
  ).toHaveAttribute("href", /#\/lesson\//);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(info.project.use.viewport?.width ?? 412);
  await page.screenshot({ path: info.outputPath("studio-home.png") });
  const search = page.getByRole("searchbox", { name: "Search learning paths" });
  await search.fill("Godot");
  await search.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Godot 4 Fundamentals" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Unreal Engine 5 Blueprints" }),
  ).toHaveCount(0);
});
