import { chromium, expect } from "@playwright/test";

if (!process.env.CI || !process.env.GDL_UPDATE_EXE)
  throw new Error("Use only the isolated Windows update runner.");
let browser;
for (let retry = 0; retry < 90 && !browser; retry += 1) {
  browser = await chromium
    .connectOverCDP("http://127.0.0.1:9222", { timeout: 1500 })
    .catch(() => undefined);
  if (!browser) await new Promise((resolve) => setTimeout(resolve, 500));
}
if (!browser) throw new Error("Could not connect to the isolated WebView.");
let page;
for (let retry = 0; retry < 60 && !page; retry += 1) {
  page = browser
    .contexts()
    .flatMap((context) => context.pages())
    .find(
      (candidate) => new URL(candidate.url()).hostname === "tauri.localhost",
    );
  if (!page) await new Promise((resolve) => setTimeout(resolve, 500));
}
if (!page) throw new Error("The isolated app WebView was not open.");
await page.evaluate(() => localStorage.setItem("gamedev:first-guide:v1", "{}"));
await page.reload();
const guest = page
  .locator("dialog[open]")
  .getByText("Continue as guest", { exact: true });
await guest.waitFor({ timeout: 20000 }).catch(() => undefined);
if (await guest.isVisible()) await guest.click();
await expect(page.locator("dialog[open]")).toHaveCount(0, { timeout: 10000 });
await page.screenshot({ path: "update-proof/01-before.png" });
const update = page
  .locator(".titlebar")
  .getByRole("button", { name: "Update", exact: true });
await update.click();
const panel = page.getByRole("region", { name: "Updates" });
await expect(panel).toContainText(process.env.GDL_LATEST_VERSION, {
  timeout: 30000,
});
// Opening the panel starts a fresh check that replaces the update handle.
// Installing before it finishes uses the closed handle, so let it settle.
await page.waitForTimeout(12000);
const install = panel.getByRole("button", { name: "Install", exact: true });
await expect(install).toBeVisible();
await page.screenshot({ path: "update-proof/02-update-available.png" });
await install.click();
process.exit(0);
