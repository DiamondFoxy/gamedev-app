// Historical smoke test for the 0.7.1 native fixture.
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const firstEmail = "first-admin@fixture.test";
const memberEmail = "added-user@fixture.test";
const invitedEmail = "invited-admin@fixture.test";
const firstPassword = "fixture-password-first-admin";
const memberPassword = "fixture-password-added-user";
const invitedPassword = "fixture-password-invited-admin";
const setupCode = "fixture-code-rotate-071";
let browser;
try {
  for (let attempt = 0; attempt < 45 && !browser; attempt++) {
    try {
      browser = await chromium.connectOverCDP("http://127.0.0.1:19286", {
        timeout: 600,
      });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  assert(browser, "Start the isolated native fixture first.");
  let page;
  for (let attempt = 0; attempt < 45 && !page; attempt++) {
    page = browser
      .contexts()
      .flatMap((context) => context.pages())
      .find((tab) => tab.url().includes("tauri.localhost"));
    if (!page) await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert(page);
  const invoke = (command, args) =>
    page.evaluate(
      ([command, args]) => window.__TAURI_INTERNALS__.invoke(command, args),
      [command, args],
    );
  assert.match(
    (await invoke("local_support", { action: "diagnostics", data: {} })).path,
    /session-smoke-071/,
  );
  const account = (action, data = {}) =>
    invoke("local_account", { action, data });
  const nav = (route) =>
    page.evaluate((route) => {
      location.hash = route;
    }, route);
  const dialog = page.getByRole("dialog", { name: "Local account sign-in" });
  const loginTitle = page.locator(".titlebar");
  const globals = () =>
    page.evaluate(() => {
      window.enrollmentFixture = "same-document";
    });

  async function fillRegistration(name, email, password) {
    await dialog.getByLabel("Name", { exact: true }).fill(name);
    await dialog.getByLabel("Username or email").fill(email);
    await dialog.getByLabel("New password", { exact: true }).fill(password);
    await dialog.getByLabel("Confirm password", { exact: true }).fill(password);
  }
  async function finishSignUp() {
    await dialog.getByRole("button", { name: "I saved the code" }).click();
    await expect(
      page.getByRole("heading", { name: "Admin Panel" }),
    ).toBeVisible();
  }
  async function signOut() {
    await nav("/settings?tab=Account");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(
      loginTitle.getByRole("link", { name: "Sign in", exact: true }),
    ).toBeVisible();
  }

  await globals();
  if (process.argv.includes("--resume")) {
    const active = await account("session");
    assert.equal(
      active?.email,
      firstEmail,
      "Resume requires the first test admin",
    );
    await nav("/admin");
    await expect(
      page.getByRole("heading", { name: "Admin Panel" }),
    ).toBeVisible();
  } else {
    await expect(
      dialog.getByRole("heading", { name: "Create the first admin account" }),
    ).toBeVisible();
    await expect(
      dialog.getByLabel("Admin setup code", { exact: true }),
    ).toHaveCount(0);
    await fillRegistration("First Fixture Admin", firstEmail, firstPassword);
    await dialog
      .getByRole("button", {
        name: "Create the first admin account",
        exact: true,
      })
      .click();
    await finishSignUp();
  }
  const first = await account("session");
  assert.equal(first.admin_mode, true);
  await assert.rejects(
    account("adminDelete", { id: first.id }),
    /last available admin/,
  );
  await assert.rejects(
    account("adminRole", { id: first.id, role: "free" }),
    /last available admin/,
  );

  await page.getByRole("button", { name: "App Settings", exact: true }).click();
  await page
    .getByLabel("New admin setup code", { exact: true })
    .fill(setupCode);
  await page
    .getByLabel("Confirm admin setup code", { exact: true })
    .fill(setupCode);
  await page
    .getByRole("button", { name: "Save setup code", exact: true })
    .click();
  await expect(
    page.getByText("Admin setup code saved.", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Users", exact: true }).click();
  await page.getByRole("button", { name: "Add user", exact: true }).click();
  const form = page.locator("form").filter({
    has: page.getByRole("heading", { name: "Add user", exact: true }),
  });
  await form.getByLabel("Name", { exact: true }).fill("Fixture Member");
  await form.getByLabel("Email or username").fill(memberEmail);
  await form.getByLabel("Password", { exact: true }).fill(memberPassword);
  await form.locator('select[name="role"]').selectOption("free");
  await form.getByRole("button", { name: "Save user" }).click();
  await expect(page.getByText(memberEmail, { exact: true })).toBeVisible();
  const member = (await account("adminUsers")).find(
    (user) => user.email === memberEmail,
  );
  await page
    .getByLabel("Role for " + memberEmail, { exact: true })
    .selectOption("admin");
  await expect
    .poll(
      async () =>
        (await account("adminUsers")).find((user) => user.id === member.id)
          ?.role,
    )
    .toBe("admin");
  const audit = await account("adminAudit");
  assert(
    audit.some(
      (row) =>
        row.actor === firstEmail &&
        row.subject === memberEmail &&
        row.action === "Promoted to admin",
    ),
  );
  await assert.rejects(
    account("adminDelete", { id: first.id }),
    /account you’re signed in with/,
  );
  await assert.rejects(
    account("delete", { current: firstPassword }),
    /account you’re signed in with/,
  );

  await signOut();
  await assert.rejects(
    account("adminSetupCode", { setupCode: "unexpected-new-code" }),
    /Administrator access/,
  );
  await nav("/signin?tab=admin");
  await dialog
    .getByRole("button", { name: "Create admin account", exact: true })
    .click();
  await fillRegistration("Invited Admin", invitedEmail, invitedPassword);
  await dialog
    .getByLabel("Admin setup code", { exact: true })
    .fill("incorrect-fixture-code");
  await dialog
    .getByRole("button", { name: "Create admin account", exact: true })
    .click();
  await expect(
    dialog.getByText("Incorrect admin setup code.", { exact: true }),
  ).toBeVisible();
  assert.equal(await account("session"), null);
  await dialog.getByLabel("Admin setup code", { exact: true }).fill(setupCode);
  await dialog
    .getByRole("button", { name: "Create admin account", exact: true })
    .click();
  await finishSignUp();
  const invited = await account("session");
  assert.equal(invited.email, invitedEmail);
  assert.equal(invited.admin_mode, true);
  assert(
    (await account("adminAudit")).some(
      (row) =>
        row.subject === invitedEmail &&
        row.actor.includes(firstEmail) &&
        row.action === "Registered admin with setup code",
    ),
  );
  await signOut();

  await nav("/signin?tab=admin");
  await dialog.getByLabel("Username or email").fill(memberEmail);
  await dialog.getByLabel("Password", { exact: true }).fill(memberPassword);
  await dialog
    .getByRole("button", { name: "Sign in as Admin", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Admin Panel" }),
  ).toBeVisible();
  assert.equal((await account("session")).email, memberEmail);
  assert.equal(
    await page.evaluate(() => window.enrollmentFixture),
    "same-document",
  );
  console.log(
    "PASS native first-admin setup, setup code changes and rejection, Admin-tab registration, Add User password, role promotion, audit attribution, last-admin protection and self-delete protection.",
  );
} finally {
  await browser?.close();
}
