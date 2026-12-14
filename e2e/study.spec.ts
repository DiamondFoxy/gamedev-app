import { expect, test } from "@playwright/test";

test("study directions highlight the Platformer without starting a project", async ({
  page,
}) => {
  await page.goto("/?test=1#/");
  const study = page.locator(".study-panel");
  await study.getByLabel("I consent to take part.").check();
  await study.getByLabel("Tester code").fill("DEMO");
  await study.getByLabel("Demo mode (excluded from reports)").check();
  await study.getByRole("button", { name: "Start testing" }).click();
  await expect(study.getByText("What to do:", { exact: true })).toBeVisible();
  await expect(study.getByText("Where to go:", { exact: true })).toBeVisible();
  await study.getByRole("button", { name: "Show me" }).click();
  const platformer = page.getByRole("button", {
    name: "Platformer",
    exact: true,
  });
  await expect(platformer).toHaveClass(/instruction-highlight/);
  await expect(
    page.getByRole("heading", { name: "New project" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toHaveCount(0);
});

test("detect all six testing tasks and exclude the demo from storage", async ({
  page,
}) => {
  await page.goto("/?test=1#/");
  const panel = page.locator(".study-panel");
  await panel.getByLabel("I consent to take part.").check();
  await panel.getByLabel("Tester code").fill("DEMO");
  await panel.getByLabel("Demo mode").check();
  await panel.getByRole("button", { name: "Start testing" }).click();
  const namesInDirections = async (...names: string[]) => {
    const directions = panel.locator("p").filter({ hasText: /^Where to go:/ });
    for (const name of names) await expect(directions).toContainText(name);
    await expect(
      panel.getByRole("button", { name: "Show me", exact: true }),
    ).toBeVisible();
  };
  await namesInDirections("Create", "Platformer", "Play");
  await panel.getByRole("link", { name: "Open Create" }).click();
  const template = page.getByRole("button", {
    name: "Platformer",
    exact: true,
  });
  await template.evaluate((element) =>
    element.scrollIntoView({ block: "center" }),
  );
  await template.click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const next = async () => {
    await expect(panel.getByText("Task detected.")).toBeVisible();
    await panel.getByRole("button", { name: "Next task" }).click();
  };
  await next();
  await namesInDirections("Node graph", "Jump", "Jump height", "Inspector");
  await page.locator(".studio-node-help").filter({ hasText: /^Jump/ }).click();
  await page.getByLabel("Jump height").fill("440");
  await next();
  await namesInDirections(
    "Assets",
    "Add coin",
    "From node",
    "To node",
    "Connect nodes",
  );
  await page.getByRole("button", { name: "Add coin", exact: true }).click();
  await page.getByLabel("Node", { exact: true }).selectOption("Add Score");
  await page.getByRole("button", { name: "Add node", exact: true }).click();
  await page
    .getByLabel("From node")
    .selectOption({ label: "On Collision (output 4)" });
  await page
    .getByLabel("To node")
    .selectOption({ label: "Add Score (input 5)" });
  await page.getByRole("button", { name: "Connect nodes" }).click();
  await next();
  await namesInDirections("Offline assistant", "Why doesn't my game work?");
  await page.getByRole("button", { name: "Why doesn't my game work?" }).click();
  await next();
  await namesInDirections("Export to Web");
  await page
    .getByRole("button", { name: "Export to Web", exact: true })
    .click();
  await next();
  await namesInDirections("Creator Tier", "Monthly");
  await panel.getByRole("link", { name: "Open plan comparison" }).click();
  await page
    .getByRole("heading", { name: /7\.500 BHD \/ month/ })
    .scrollIntoViewIfNeeded();
  await next();
  for (const answer of await panel.locator("select[name^=sus]").all())
    await answer.selectOption("3");
  await panel.getByLabel(/How likely are you/).fill("8");
  await panel.getByRole("button", { name: "Finish session" }).click();
  await expect(
    panel.getByText("Demo complete. No results were stored."),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("gamedev:stage6:records")),
  ).toBeNull();
});
