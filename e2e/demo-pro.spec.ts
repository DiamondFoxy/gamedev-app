import { expect, test } from "@playwright/test";

test("Demo upgrade unlocks a Creator Tier lesson without sign-in or admin approval", async ({
  page,
}) => {
  await page.goto("/#/lesson/unreal-engine-5-blueprints-1");
  await expect(
    page.getByRole("heading", { name: "Advanced lesson" }),
  ).toBeVisible();
  await page.goto("/#/pro");
  await page
    .getByRole("button", {
      name: "Upgrade to Creator Tier · Demo",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Upgrade to Creator Tier · Demo",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.goto("/#/lesson/unreal-engine-5-blueprints-1");
  await expect(
    page.getByRole("heading", { name: "Intro to UE5 & Blueprints" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Intro to UE5 & Blueprints" }),
  ).toBeVisible();
  await page.goto("/#/create");
  await page.getByRole("button", { name: "Platformer", exact: true }).click();
  await expect(page.locator(".studio-asset-list button")).toHaveCount(33);
  await page.getByRole("button", { name: "Sounds", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Preview / })).toHaveCount(15);
});

test("Learner Plus opens advanced lessons weekly but keeps Creator extras locked", async ({
  page,
}) => {
  await page.goto("/#/pro");
  const plus = page.locator(".plus-plan");
  await expect(plus).toContainText("Learner Plus");
  await expect(plus).toContainText("/ week");
  await expect(plus).toContainText("Unity & Unreal plugin");
  await expect(page.locator(".plan-comparison thead th")).toHaveText([
    "Feature",
    "Free",
    "Learner Plus",
    "Creator Tier",
  ]);
  await plus.getByRole("button", { name: "Get Learner Plus · Demo" }).click();
  await expect(
    plus.getByRole("button", { name: "Current Learner Plus Plan" }),
  ).toBeDisabled();
  await page.goto("/#/lesson/unreal-engine-5-blueprints-1");
  await expect(
    page.getByRole("heading", { name: "Intro to UE5 & Blueprints" }),
  ).toBeVisible();
  await page.goto("/#/create");
  await page.getByRole("button", { name: "Platformer", exact: true }).click();
  await expect(page.locator(".studio-asset-list button")).toHaveCount(10);
});
