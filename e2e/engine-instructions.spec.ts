import { expect, test, type Page } from "@playwright/test";

const skipGuide = async (page: Page) => {
  const skip = page.getByRole("button", { name: "Skip guide" });
  if (await skip.isVisible().catch(() => false)) await skip.click();
};

test("the Collisions chapter unlocks its questions and awards a two-of-three pass", async ({
  page,
}) => {
  await page.goto("/#/chapters/2d/4");
  await skipGuide(page);
  await page
    .getByRole("navigation", { name: "Task sections" })
    .getByRole("button", { name: /Questions/ })
    .click();
  await expect(page.getByRole("heading", { name: /QUESTIONS/ })).toBeFocused();
  await expect(page.getByText(/Finish the steps first\./)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Check answers" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "I've done it" }).click();
  await page.getByLabel("A collision shape").check();
  await page
    .getByLabel("Create ▸ Your project ▸ Node ▸ Collider ▸ Add node")
    .check();
  await page.getByRole("button", { name: "Check answers" }).click();
  await expect(page.getByText(/[23] of 3 correct/)).toBeVisible();
  await expect(page.getByText(/Chapter complete!/)).toBeVisible();
  await expect(page.getByText(/First-try bonus applied/)).toBeVisible();
});

test("a wrong answer links back to the step to review and allows a retry", async ({
  page,
}) => {
  await page.goto("/#/chapters/2d/4");
  await skipGuide(page);
  await page.getByRole("button", { name: "I've done it" }).click();
  await page.getByLabel("A sound effect").check();
  await page.getByLabel("Create ▸ Platformer").check();
  await page.getByRole("button", { name: "Check answers" }).click();
  await expect(page.getByText(/You need 2 of 3 to pass/)).toBeVisible();
  await expect(
    page
      .getByRole("button", { name: /Review (step \d|where to find it)/ })
      .first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("button", { name: "Check answers" }),
  ).toBeVisible();
});

test("both Collider questions award a learned mark that survives a reload", async ({
  page,
}) => {
  await page.goto("/#/glossary/collider");
  await skipGuide(page);
  await expect(page.getByRole("heading", { name: /WHAT IT IS/ })).toBeVisible();
  await page.getByRole("button", { name: "I've done it" }).click();
  await page.getByLabel("A shape used for collision or overlap tests.").check();
  await page
    .getByLabel("Create ▸ Your project ▸ Node ▸ Collider ▸ Add node")
    .check();
  await page.getByRole("button", { name: "Check answers" }).click();
  await expect(page.getByText("2 of 2 correct")).toBeVisible();
  await expect(page.getByText("Learned ✓").first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("Learned ✓").first()).toBeVisible();
});

test("engine terms are searchable and the selected engine follows the learner", async ({
  page,
}) => {
  await page.goto("/#/glossary?term=Box%20Collider%202D");
  await skipGuide(page);
  await expect(
    page.getByRole("heading", { name: "Collider", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open Collider" }).click();
  await page
    .getByRole("group", { name: "Engine" })
    .getByRole("button", { name: "Godot 4.3+" })
    .click();
  await expect(page.getByText("CollisionShape2D").first()).toBeVisible();
  await page.goto("/#/lesson/unity-2d-starter-path-1");
  await expect(
    page
      .getByRole("group", { name: "Engine" })
      .getByRole("button", { name: "Godot 4.3+" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Create a scene with a Node2D root.").first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "I've done it" }).click();
  await expect(page.getByText("4 of 4 steps done")).toBeVisible();
  await page.reload();
  await expect(page.getByText("4 of 4 steps done")).toBeVisible();
});

test("every section has its numbered heading and each engine has a location", async ({
  page,
}) => {
  await page.goto("/#/lesson/unity-2d-starter-path-1");
  await skipGuide(page);
  for (const name of [
    /WHAT TO DO/,
    /WHERE TO FIND IT/,
    /HOW TO DO IT/,
    /QUESTIONS/,
  ])
    await expect(page.getByRole("heading", { name })).toBeVisible();
  for (const engine of [
    "Our Visual Editor",
    "Unity 6 LTS",
    "Unreal 5.4+",
    "Godot 4.3+",
  ]) {
    await page
      .getByRole("group", { name: "Engine" })
      .getByRole("button", {
        name: new RegExp("^" + engine.replace("+", "\\+")),
      })
      .click();
    await expect(page.locator(".task-trails .task-chip").first()).toBeVisible();
    await expect(page.getByText(/Highlighted panel:/)).toBeVisible();
  }
});
