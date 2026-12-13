import { expect, test } from "@playwright/test";

test("home previews an illustrated term and opens the free Unity lesson", async ({
  page,
}) => {
  await page.goto("/#/");
  const preview = page.locator(".mvp-home-demo");
  await expect(
    preview.getByRole("heading", { name: "Try it now" }),
  ).toBeVisible();
  await preview.getByRole("button", { name: "Sprite", exact: true }).click();
  const tooltip = preview.getByRole("tooltip").filter({ visible: true });
  await expect(tooltip).toContainText(/two-dimensional image/i);
  await expect(tooltip.locator("img")).toBeVisible();
  await expect
    .poll(() =>
      tooltip
        .locator("img")
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await preview.getByRole("link", { name: /Start this lesson free/ }).click();
  await expect(
    page.getByRole("heading", { name: "Setting Up Your First 2D Scene" }),
  ).toBeVisible();
});

test("Creator Tier displays Bahrain dinars with three decimal places", async ({
  page,
}) => {
  await page.goto("/#/pro");
  await page.getByRole("button", { name: "Monthly", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /[0-9]+\.[0-9]{3} BHD \/ month/ }),
  ).toBeVisible();
});
