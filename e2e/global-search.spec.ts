import { expect, test } from "@playwright/test";

test("global search opens the exact step without sign-in", async ({ page }) => {
  await page.goto("/#/");
  await page
    .getByRole("button", { name: "Search the app" })
    .filter({ visible: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Search the app" });
  const field = dialog.getByRole("combobox");
  await dialog.getByRole("button", { name: "Steps", exact: true }).click();
  await field.fill("setting up your first 2d scene twice");
  await expect(
    dialog.getByRole("option", { name: /Review your result/ }).first(),
  ).toBeVisible();
  await field.press("Enter");
  await expect(page).toHaveURL(/unity-2d-starter-path-1\?step=2$/);
  await expect(
    page.getByRole("heading", { name: "Review your result", exact: true }),
  ).toBeVisible();
});

test("search tolerates a misspelling and closes with Escape", async ({
  page,
}) => {
  await page.goto("/#/glossary");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search the app" });
  await dialog.getByRole("button", { name: "Glossary", exact: true }).click();
  await dialog.getByRole("combobox").fill("Collder");
  await expect(
    dialog.getByRole("option", { name: /Collider/ }).first(),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});
