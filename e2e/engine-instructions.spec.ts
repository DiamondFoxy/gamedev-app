import { expect, test } from "@playwright/test";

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
});
