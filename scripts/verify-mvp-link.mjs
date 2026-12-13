import { chromium, expect } from "@playwright/test";

const url = new URL(process.argv[2]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  await page.goto(url.href);
  const guide = page.getByRole("button", { name: "Skip guide" });
  if (await guide.isVisible()) await guide.click();
  const demo = page.getByRole("heading", { name: "Try it now" });
  await expect(demo).toBeVisible();
  await page.getByRole("link", { name: "Create a game", exact: true }).click();
  await page.getByRole("button", { name: "Platformer", exact: true }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Stop", exact: true }),
  ).toBeVisible();
  await page.goto(url.href);
  await page.getByRole("link", { name: "Start this lesson free" }).click();
  await page
    .getByRole("button", { name: "Sprite", exact: true })
    .first()
    .hover();
  await expect(
    page.getByRole("tooltip").filter({ visible: true }).first(),
  ).toBeVisible();
  await page.screenshot({ path: "public-mvp-proof.png" });
  console.log(url.href);
} finally {
  await browser.close();
}
