import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";

test("edit a template, undo, persist, and export a game", async ({ page }) => {
  await page.goto("/#/create");
  await page.getByRole("button", { name: "Platformer", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Platformer" })).toBeVisible();
  await expect(page.locator(".studio-asset-list button")).toHaveCount(10);
  await page.getByRole("button", { name: "Add coin", exact: true }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Stop", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Project name").fill("Coin challenge");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByLabel("Project name")).toHaveValue("Platformer");
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  const downloadable = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export to Web" }).click();
  const archive = await downloadable;
  expect(archive.suggestedFilename()).toBe("game-web.zip");
  const entries = unzipSync(await readFile((await archive.path())!));
  const exported = await page.context().newPage();
  const errors: string[] = [];
  exported.on("pageerror", (failure) => errors.push(failure.message));
  await exported.setContent(strFromU8(entries["index.html"]));
  await expect
    .poll(() =>
      exported
        .locator("canvas")
        .evaluate(
          (canvas: HTMLCanvasElement) =>
            canvas.getContext("2d")!.getImageData(0, 0, 1, 1).data[3],
        ),
    )
    .toBe(255);
  expect(errors).toEqual([]);
  await exported.close();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Coin challenge" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Coin challenge", exact: true })
    .click();
  await page.getByLabel("Scene name", { exact: true }).fill("Bonus room");
  await page.getByRole("button", { name: "Add scene", exact: true }).click();
  await expect(page.getByLabel("Active scene")).toHaveValue(/^[\da-f-]{36}$/i);
  await page.getByLabel("Scene name", { exact: true }).fill("Treasure room");
  await page.getByRole("button", { name: "Rename scene", exact: true }).click();
  await page.getByLabel("Active scene").selectOption({ label: "Main" });
  await expect(
    page
      .getByLabel("From node")
      .locator("option")
      .filter({ hasText: "On Collision" }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Sounds", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Preview / })).toHaveCount(5);
  await page.getByLabel("Search sounds").fill("coin");
  await expect(
    page.getByRole("button", { name: "Preview Coin", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Projects", exact: true }).click();
  await page.getByRole("button", { name: "Clicker", exact: true }).click();
  await page.getByRole("button", { name: "Projects", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Top-down collector" }),
  ).toBeDisabled();
});

test("community store labels purchases as a demo", async ({ page }) => {
  await page.goto("/#/create");
  await page.getByRole("link", { name: "Community store" }).click();
  await expect(
    page.getByText("Creators earn 85%, platform fee 15%."),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Demo purchase (no payment taken) · 1.250 BHD",
    })
    .click();
  await expect(page.getByRole("status")).toHaveText(
    "Demo purchase completed for Forest tiles.",
  );
});
