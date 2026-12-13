import { expect, test } from "@playwright/test";
test.use({ storageState: { cookies: [], origins: [] } });
test("first launch guide can be skipped and replayed", async ({ page }) => {
  await page.goto("/#/");
  const guide = page.getByRole("dialog", {
    name: /build your first game without code/i,
  });
  await expect(guide).toBeVisible();
  await guide.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "العربية", exact: true }).click();
  await expect(page.locator(".first-guide")).toHaveAttribute("dir", "rtl");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Skip guide" }).click();
  await page.reload();
  await expect(page.locator(".first-guide")).toHaveCount(0);
  await page.goto("/#/settings?tab=General");
  await page.getByRole("button", { name: "Replay the guide" }).click();
  await expect(guide).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
});
