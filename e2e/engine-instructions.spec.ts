import { expect, test } from "@playwright/test";

test("the Collisions chapter unlocks its questions and awards a two-of-three pass", async ({
  page,
}) => {
  await page.goto("/#/chapters/2d/4");
  await page
    .getByRole("navigation", { name: "Task sections" })
    .getByRole("button", { name: "Questions" })
    .click();
  await expect(page.getByRole("heading", { name: /QUESTIONS/ })).toBeFocused();
  await expect(page.getByText("Finish the steps first.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Check answers" }),
  ).toBeDisabled();
  await page.getByText("How to do it in each engine", { exact: true }).click();
  await page.getByRole("button", { name: "I've done it" }).click();
  await page
    .getByLabel("Add a CollisionShape2D child in the Scene dock")
    .check();
  await page.getByRole("radio", { name: "False", exact: true }).check();
  await page.getByLabel("Increase the sprite's brightness").check();
  await page.getByRole("button", { name: "Check answers" }).click();
  await expect(page.getByText("2 of 3 correct")).toBeVisible();
  await expect(page.getByText(/Chapter complete!/)).toBeVisible();
});

test("both Collider questions award a learned mark that survives a reload", async ({
  page,
}) => {
  await page.goto("/#/glossary?term=Box%20Collider%202D");
  await page.getByLabel("A shape the engine tests for contact").check();
  await page.getByLabel("Inspector → Add Component").check();
  await page.getByRole("button", { name: "Check answers" }).click();
  await expect(page.getByText("Learned ✓")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Learned ✓")).toBeVisible();
});

test("engine terms are searchable and the selected engine follows the learner", async ({
  page,
}) => {
  await page.goto("/#/glossary?term=Box%20Collider%202D");
  await expect(
    page.getByRole("heading", { name: "Collider", exact: true }),
  ).toBeVisible();
  await page.getByText("In each engine", { exact: true }).click();
  const godot = page.getByRole("button", { name: "Godot", exact: true });
  await godot.click();
  await expect(page.getByText("Godot 4.3+", { exact: true })).toBeVisible();
  await page.goto("/#/lesson/unity-2d-starter-path-1");
  await page.getByText("How to do it in each engine", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Godot", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/Assign a RectangleShape2D/)).toBeVisible();
  await page.getByRole("button", { name: "I've done it" }).click();
  await expect(page.getByText("4 of 4 steps done")).toBeVisible();
  await page.reload();
  await page.getByText("How to do it in each engine", { exact: true }).click();
  await expect(page.getByText("4 of 4 steps done")).toBeVisible();
});
