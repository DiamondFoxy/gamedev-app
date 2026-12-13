import { expect, test } from "@playwright/test";

const users = [
  ["free", process.env.SEED_FREE_PASSWORD],
  ["pro", process.env.SEED_PRO_PASSWORD],
  ["admin", process.env.SEED_ADMIN_PASSWORD],
] as const;
for (const [role, password] of users) {
  test("confirmed " + role + " user can sign in", async ({ page }) => {
    test.skip(
      !password || !process.env.E2E_SUPABASE_URL,
      "Requires the three seeded accounts in a configured test project.",
    );
    await page.goto("/#/signin");
    const email = role + "@test.app";
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Account role · " + role)).toBeVisible();
    await page.goto("/#/lesson/unreal-engine-5-blueprints-1");
    if (role === "free")
      await expect(
        page.getByRole("heading", { name: "Creator Tier lesson" }),
      ).toBeVisible();
    else
      await expect(
        page.getByRole("heading", { name: "Intro to UE5 & Blueprints" }),
      ).toBeVisible();
  });
}
