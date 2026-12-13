import { expect, test } from "@playwright/test";

test("Demo upgrade unlocks a Pro lesson without sign-in or admin approval", async ({
  page,
}) => {
  await page.goto("/#/lesson/unreal-engine-5-blueprints-1");
  await expect(page.getByRole("heading", { name: "Pro lesson" })).toBeVisible();
  await page.goto("/#/pro");
  await page
    .getByRole("button", { name: "Upgrade to Pro · Demo", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Upgrade to Pro · Demo", exact: true }),
  ).toHaveCount(0);
  await page.goto("/#/lesson/unreal-engine-5-blueprints-1");
  await expect(
    page.getByRole("heading", { name: "Intro to UE5 & Blueprints" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Intro to UE5 & Blueprints" }),
  ).toBeVisible();
});
