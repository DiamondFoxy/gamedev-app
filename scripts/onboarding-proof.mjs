import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
const base = "http://127.0.0.1:1423/";
const output = "MVP_Evidence/onboarding";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(base);
  const guide = page.locator(".first-guide");
  await expect(guide).toBeVisible();
  for (const step of [1, 2, 3, 4, 5, 6]) {
    await page.screenshot({ path: output + "/guide-" + step + ".png" });
    if (step !== 6)
      await guide.getByRole("button", { name: "Next", exact: true }).click();
  }
  await guide.getByRole("button", { name: "Continue with Google" }).click();
  await expect(
    guide.getByText("Google sign-in isn’t set up yet."),
  ).toBeVisible();
  await page.screenshot({ path: output + "/google-setup-message.png" });
  await guide.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(
    guide.getByText("GitHub sign-in isn’t set up yet."),
  ).toBeVisible();
  await page.screenshot({ path: output + "/github-setup-message.png" });
  await guide.getByRole("button", { name: "Continue as guest" }).click();
  await expect(page.getByLabel("Guided tour", { exact: true })).toBeVisible();
  await page.screenshot({ path: output + "/guided-tour.png" });
  await page.getByRole("button", { name: "Exit tour" }).click();
  await page.goto(base + "#/pro");
  await expect(
    page.getByText("Free during testing", { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: output + "/pro-free-during-testing.png" });
  await page.goto(base + "#/lesson/unreal-engine-5-blueprints-1");
  await expect(
    page.getByRole("heading", { name: "Intro to UE5 & Blueprints" }),
  ).toBeVisible();
} finally {
  await browser.close();
}
