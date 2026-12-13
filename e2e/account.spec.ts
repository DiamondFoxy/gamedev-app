import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
const url = process.env.E2E_SUPABASE_URL;
const secret = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;
test.skip(
  !url || !secret,
  "Requires a local Supabase instance with the schema and seed applied.",
);
test("a free account signs in, syncs guest progress, and cannot access admin or a Creator Tier lesson", async ({
  page,
  browser,
}) => {
  const api = createClient(url!, secret!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const email = "learner-" + crypto.randomUUID() + "@example.test";
  const password = "Local-test-password-29";
  const { data, error } = await api.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("Account creation failed.");
  try {
    await page.goto("/#/lesson/unity-2d-starter-path-1");
    await page.getByRole("radio", { name: /Create a 2D scene/ }).check();
    await page
      .getByRole("button", { name: "Check answer", exact: true })
      .click();
    await expect(page.getByText(/Correct\./)).toBeVisible();
    await page.goto("/#/signin");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText(email)).toBeVisible();
    await expect
      .poll(
        async () =>
          (
            await api
              .from("progress")
              .select("lesson")
              .eq("user_id", data.user!.id)
          ).data?.length,
      )
      .toBe(1);
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(
      page.getByRole("link", { name: "Sign in", exact: true }).last(),
    ).toBeVisible();
    const secondDevice = await browser.newContext();
    try {
      const secondPage = await secondDevice.newPage();
      await secondPage.goto("/#/signin");
      await secondPage.getByLabel("Email").fill(email);
      await secondPage.getByLabel("Password").fill(password);
      await secondPage
        .getByRole("button", { name: "Sign in", exact: true })
        .click();
      await expect(secondPage.getByText(email)).toBeVisible();
      await secondPage.goto("/#/lesson/unity-2d-starter-path-1");
      await expect(
        secondPage.getByRole("button", { name: "Review your result" }).first(),
      ).toBeEnabled();
    } finally {
      await secondDevice.close();
    }
    await page.goto("/#/signin");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText(email)).toBeVisible();
    await page.goto("/#/lesson/unreal-engine-5-blueprints-1");
    await expect(
      page.getByRole("heading", { name: "Creator Tier lesson" }),
    ).toBeVisible();
    await page.goto("/#/admin");
    await expect(
      page.getByText("Administrator access required."),
    ).toBeVisible();
  } finally {
    await api.auth.admin.deleteUser(data.user.id);
  }
});
test("an admin creates, edits, and deletes a glossary entry", async ({
  page,
}) => {
  const api = createClient(url!, secret!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const email = "admin-" + crypto.randomUUID() + "@example.test";
  const password = "Local-test-password-33";
  const term = "Test Term " + crypto.randomUUID().slice(0, 8);
  const { data, error } = await api.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("Account creation failed.");
  try {
    const result = await api
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", data.user.id);
    if (result.error) throw result.error;
    await page.goto("/#/signin");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText(email)).toBeVisible();
    await page.goto("/#/admin");
    await page.getByRole("button", { name: "Glossary", exact: true }).click();
    await page.getByLabel("Term", { exact: true }).fill(term);
    await page.getByLabel("Category", { exact: true }).fill("Testing");
    await page
      .getByLabel("Definition", { exact: true })
      .fill("Original definition.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(
      page.getByRole("heading", { name: "Edit glossary term" }),
    ).toBeVisible();
    await page
      .getByLabel("Definition", { exact: true })
      .fill("Edited definition.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
    const stored = await api
      .from("glossary")
      .select("definition")
      .eq("term", term)
      .single();
    expect(stored.data?.definition).toBe("Edited definition.");
    const mobile = (await page.viewportSize())!.width < 768;
    if (mobile) await page.goto("/#/more");
    await page.getByRole("button", { name: "Edit mode" }).click();
    await page.goto("/#/glossary");
    const entry = page
      .locator("section.card")
      .filter({ has: page.getByRole("heading", { name: term, exact: true }) });
    page.once(
      "dialog",
      (dialog) => void dialog.accept("Published definition."),
    );
    await entry
      .getByRole("button", { name: "Edit definition", exact: true })
      .click();
    await expect(page.getByText("Draft saved.")).toBeVisible();
    await expect(entry).toContainText("Edited definition.");
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await expect(entry).toContainText("Published definition.");
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByText("Published.", { exact: true })).toBeVisible();
    await expect(entry).toContainText("Published definition.");
    if (mobile) await page.goto("/#/more");
    await page.getByRole("button", { name: "Edit mode" }).click();
    await page.goto("/#/admin");
    await page.getByRole("button", { name: "Glossary", exact: true }).click();
    await page.getByText(term, { exact: true }).click();
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "New glossary term" }),
    ).toBeVisible();
  } finally {
    await api.from("glossary").delete().eq("term", term);
    await api.auth.admin.deleteUser(data.user.id);
  }
});
