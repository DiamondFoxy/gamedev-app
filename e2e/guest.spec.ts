import { test, expect } from "@playwright/test";
test("guest opens a Free lesson and sees a glossary tooltip", async ({
  page,
}) => {
  await page.goto("/#/lesson/unity-2d-starter-path-1");
  await expect(
    page.getByRole("heading", { name: "Setting Up Your First 2D Scene" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sprite", exact: true }).focus();
  await expect(page.getByRole("tooltip")).toContainText(
    "two-dimensional image",
  );
  await expect(
    page.getByRole("heading", { name: "Step knowledge check" }),
  ).toBeVisible();
});
test("guest cannot open a Creator Tier lesson", async ({ page }) => {
  await page.goto("/#/lesson/unreal-engine-5-blueprints-1");
  await expect(
    page.getByRole("heading", { name: "Creator Tier lesson" }),
  ).toBeVisible();
  await expect(page.getByText("Create an Actor Blueprint")).toHaveCount(0);
});
