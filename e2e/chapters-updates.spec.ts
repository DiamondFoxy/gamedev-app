import { expect, test } from "@playwright/test";

test("chapter rewards are shown once and completion loads after refresh", async ({
  page,
}) => {
  await page.goto("/#/chapters");
  await expect(
    page.getByRole("heading", { name: "Your first 2D game" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Your first 3D game" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Game idea and loop", exact: true })
    .click();
  await expect(page.getByText("Easy · +20 XP · +10 gems")).toBeVisible();
  await page.getByRole("button", { name: "C#", exact: true }).click();
  await expect(page.locator("pre")).toContainText("Console.WriteLine");
  await page.getByRole("radio", { name: "Read input, update, draw" }).check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(
    page.getByText(/Chapter complete! \+30 XP · \+15 gems/),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Check answer" }),
  ).toBeDisabled();
});

test("the Update panel and sign-in diagnostics are accessible from Settings", async ({
  page,
}) => {
  await page.route(
    "https://raw.githubusercontent.com/DiamondFoxy/gamedev-content/main/content/manifest.json",
    (route) => route.fulfill({ json: { version: 2 } }),
  );
  await page.goto("/#/settings?tab=About");
  await expect(
    page.getByRole("heading", { name: "Sign-in diagnostics" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Copy diagnostics" }),
  ).toBeVisible();
  const update = page.getByRole("button", { name: "Update", exact: true });
  await expect(update).toHaveAttribute("title", "Content update available: 2");
  await update.click();
  const panel = page.getByRole("region", { name: "Updates", exact: true });
  await expect(
    panel.getByRole("button", { name: "Update content to version 2" }),
  ).toBeVisible();
  await expect(panel.getByText("Last checked", { exact: false })).toBeVisible();
});
