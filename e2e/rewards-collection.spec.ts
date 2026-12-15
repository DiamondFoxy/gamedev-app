import { expect, test } from "@playwright/test";

test("rewards are grouped, earned by progress and equipped", async ({
  page,
}) => {
  await page.goto("/#/rewards");
  for (const heading of [
    "Themes",
    "Profile icons",
    "Avatar frames",
    "Profile banners",
    "Create studio packs",
    "Bonus lessons",
    "Course badges",
  ])
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
  const starter = page
    .locator(".reward-card")
    .filter({ hasText: "Starter Controller" });
  await starter.getByRole("button", { name: "Equip" }).click();
  await expect(
    starter.getByRole("button", { name: "Equipped ✓" }),
  ).toBeDisabled();
  const crown = page.locator(".reward-card").filter({ hasText: "Crown" });
  await expect(crown).toContainText("Earn only");
  await expect(
    crown.getByRole("button", { name: "Locked · Reach level 8" }),
  ).toBeDisabled();
  await expect(page.locator(".badge-tile").first()).toContainText("/");
  await page.goto("/#/paths");
  await expect(page.locator(".path-card .course-badge").first()).toBeVisible();
});

test("only Creator Tier can mix theme parts", async ({ page }) => {
  await page.goto("/#/settings?tab=Appearance");
  await expect(page.getByRole("button", { name: "Mix themes" })).toBeDisabled();
  await page.goto("/#/pro");
  await page
    .getByRole("button", {
      name: "Upgrade to Creator Tier · Demo",
      exact: true,
    })
    .click();
  await page.goto("/#/settings?tab=Appearance");
  await page.getByRole("button", { name: "Mix themes" }).click();
  await page
    .getByRole("combobox", { name: "Surfaces from theme" })
    .selectOption({ label: "Ocean Blue" });
  await page
    .getByRole("combobox", { name: "Accents from theme" })
    .selectOption({ label: "Sunset Orange" });
  await page.getByRole("button", { name: "Save custom theme" }).click();
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(19, 35, 58)",
  );
  await expect(page.getByRole("button", { name: "My mix" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("button", { name: "Publish for everyone" }),
  ).toHaveCount(0);
});

test("gem courses stay locked until bought with gems", async ({ page }) => {
  await page.goto("/#/paths/boss-battle-design");
  await expect(page.getByRole("heading", { name: "Gem course" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Unlock with 300 Gems" }),
  ).toBeDisabled();
  await expect(page.getByRole("link", { name: "Open lesson" })).toHaveCount(0);
  await page.goto("/#/lesson/boss-battle-design-1");
  await expect(page.getByRole("heading", { name: "Gem course" })).toBeVisible();
  await page.goto("/#/rewards");
  await expect(
    page.getByRole("heading", { name: "Gem courses", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".reward-card").filter({ hasText: "Boss Battle Design" }),
  ).toContainText("300 Gems");
});
