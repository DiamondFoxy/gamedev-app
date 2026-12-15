import { expect, test } from "@playwright/test";

test("free learners see the engine plugins locked", async ({ page }) => {
  await page.goto("/#/engine");
  await expect(
    page.getByRole("heading", { name: "Editor plugins" }),
  ).toBeVisible();
  const unity = page.locator(".plugin-card").filter({ hasText: "Unity" });
  await expect(unity).toContainText("Not installed");
  await expect(unity.getByRole("link")).toContainText(
    "Learner Plus or Creator Tier",
  );
});

test("Learner Plus chooses to install a plugin after seeing what it adds", async ({
  page,
}) => {
  await page.goto("/#/pro");
  await page.getByRole("button", { name: "Get Learner Plus · Demo" }).click();
  await page.goto("/#/engine");
  const unreal = page.locator(".plugin-card").filter({ hasText: "Unreal" });
  await expect(unreal).toContainText("Not installed");
  await unreal.getByRole("button", { name: "Install plugin…" }).click();
  const confirm = unreal.getByRole("group", {
    name: "Install the Unreal Engine 5 plugin",
  });
  await expect(confirm).toContainText("Plugins/GameDevLearningHelper");
  await expect(confirm).toContainText("Nothing is sent to the internet");
  await expect(confirm).toContainText("Visual Studio 2022");
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(confirm).toHaveCount(0);
  await unreal.getByRole("button", { name: "Install plugin…" }).click();
  const download = page.waitForEvent("download");
  await unreal.getByRole("button", { name: "Download ZIP instead" }).click();
  expect((await download).suggestedFilename()).toBe("unreal-helper.zip");
});
