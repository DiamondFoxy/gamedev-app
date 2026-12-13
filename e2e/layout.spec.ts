import { expect, test } from "@playwright/test";

test("public Home loads the shipped brand and Creator Tier pricing", async ({
  page,
}) => {
  await page.goto("/#/");
  await expect(page).toHaveTitle(/Game Dev Learning/);
  await expect(
    page.getByRole("heading", { name: "Welcome to Game Dev Learning" }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    /\[App Name\]|logo\s*·\s*240|hero_banner|user_avatar/,
  );
  for (const image of [
    "Game Dev Learning logo",
    "A teal game character on platforms with gold coins",
    "Learner avatar",
  ]) {
    const visual = page.getByAltText(image, { exact: true }).first();
    if (image === "Game Dev Learning logo" && !(await visual.count())) continue;
    await expect(visual).toHaveJSProperty("complete", true);
    await expect
      .poll(() =>
        visual.evaluate((node: HTMLImageElement) => node.naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  await page.goto("/#/pro");
  await expect(page.getByRole("heading", { name: /7\.500 BHD/ })).toBeVisible();
  await page.getByRole("button", { name: /Yearly/ }).click();
  await expect(
    page.getByRole("heading", { name: /55\.800 BHD/ }),
  ).toBeVisible();
});
const screens = [
  ["", "Welcome to Game Dev Learning"],
  ["paths", "Tutorials"],
  ["glossary", "Game Dev Glossary"],
  ["engine", "Engine Connect"],
  ["rewards", "Rewards & Gem Shop"],
  ["pro", "Simple, Friendly Pricing"],
  ["settings", "Settings"],
  ["admin", "Admin"],
];
test("captures each reference route without horizontal overflow", async ({
  page,
}, info) => {
  for (const [route, heading] of screens) {
    await page.goto("/#/" + route);
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
    if (route === "paths")
      await expect(
        page.getByRole("heading", {
          name: "Unity 2D Starter Path",
          exact: true,
        }),
      ).toBeVisible();
    if (route === "glossary")
      await expect(
        page.getByRole("heading", { name: "Blueprint", exact: true }),
      ).toBeVisible();
    if (route === "rewards")
      await expect(
        page.getByRole("button", { name: "Claim Daily Reward" }),
      ).toBeEnabled();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(info.project.use.viewport?.width ?? 412);
    await page.screenshot({
      path: info.outputPath((route || "home") + ".png"),
    });
  }
});
test("guest daily check-in survives reload and prevents a duplicate claim", async ({
  page,
}) => {
  await page.goto("/#/rewards");
  await page.getByRole("button", { name: "Claim Daily Reward" }).click();
  await expect(page.getByText("Daily reward claimed.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Claimed ✓" })).toBeDisabled();
  await expect(
    page.getByRole("main").getByText("25 Gems", { exact: true }),
  ).toBeVisible();
});
test("the installed web shell opens bundled Free lessons offline", async ({
  page,
  context,
}) => {
  await page.goto("/#/paths");
  await expect(
    page.getByRole("heading", { name: "Unity 2D Starter Path", exact: true }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.goto("/#/lesson/unity-2d-starter-path-1");
  await expect(
    page.getByRole("heading", { name: "Setting Up Your First 2D Scene" }),
  ).toBeVisible();
  await expect(
    page.getByText("Offline. Progress is saved on this device."),
  ).toBeVisible();
});

test("reference routes fit on a 4K desktop", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "4K desktop layout check.");
  await page.setViewportSize({ width: 3840, height: 2160 });
  for (const [route, heading] of screens) {
    await page.goto("/#/" + route);
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(3840);
  }
});
