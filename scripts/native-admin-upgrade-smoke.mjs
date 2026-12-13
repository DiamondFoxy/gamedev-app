// Historical smoke test for the 0.7.2 native fixture.
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const firstEmail = "first@admin-upgrade.test";
const learnerEmail = "learner@admin-upgrade.test";
const newEmail = "new@admin-upgrade.test";
const disabledEmail = "disabled@admin-upgrade.test";
const firstPassword = "fixture-only-first-password";
const learnerPassword = "fixture-only-learner-password";
const newPassword = "fixture-only-new-password";
const rotatedCode = "072-code";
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
  assert(browser, "Start the isolated native fixture.");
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
    /session-smoke-072/,
  );
  const account = (action, data = {}) =>
    invoke("local_account", { action, data });
  const nav = (route) =>
    page.evaluate((route) => {
      location.hash = route;
    }, route);
  const dialog = page.getByRole("dialog", { name: "Local account sign-in" });
  const titleBar = page.locator(".titlebar");
  const hint = dialog.getByText(
    "Default code: GAMEDEV-ADMIN. Change it in Admin → App Settings.",
    { exact: true },
  );
  const heading = (name) => dialog.getByRole("heading", { name, exact: true });
  const button = (name) => dialog.getByRole("button", { name, exact: true });
  const field = (name) =>
    dialog.getByLabel(name, { exact: name !== "Admin setup code" });
  const firstStage = process.argv.includes("--resume");
  await page.evaluate(() => {
    window.adminUpgradeFixture = "same-document";
  });

  async function populate(name, email, password) {
    await field("Name").fill(name);
    await field("Username or email").fill(email);
    await field("New password").fill(password);
    await field("Confirm password").fill(password);
  }
  async function signOut() {
    await nav("/settings?tab=Account");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(
      titleBar.getByRole("link", { name: "Sign in", exact: true }),
    ).toBeVisible();
  }
  async function beginAdminSignIn(email, password) {
    await nav("/signin?tab=admin");
    await field("Username or email").fill(email);
    await field("Password").fill(password);
    await button("Sign in as Admin").click();
  }
  async function completeSignup() {
    await button("I saved the code").click();
    await expect(
      page.getByRole("heading", { name: "Admin Panel", exact: true }),
    ).toBeVisible();
  }

  if (!firstStage) {
    await expect(heading("Create the first admin account")).toBeVisible();
    await expect(field("Admin setup code")).toHaveCount(0);
    await populate("First Admin", firstEmail, firstPassword);
    await button("Create the first admin account").click();
    await completeSignup();
    await account("adminCreate", {
      name: "Learner",
      email: learnerEmail,
      password: learnerPassword,
      role: "free",
    });
  }
  if (await account("session")) await signOut();

  await beginAdminSignIn(learnerEmail, learnerPassword);
  await expect(heading("Make this account an admin")).toBeVisible();
  await expect(field("Username or email")).toHaveValue(learnerEmail);
  await expect(field("Username or email")).not.toBeEditable();
  await expect(field("Password")).toBeFocused();
  await expect(hint).toBeVisible();
  await expect(button("Create a separate admin account")).toBeVisible();
  await expect(button("Sign in as a user")).toBeVisible();
  assert.equal(await account("session"), null);
  await field("Password").fill(learnerPassword);
  await field("Admin setup code").fill("wrong-code");
  await button("Upgrade to Admin").click();
  await expect(
    dialog.getByText("Incorrect admin setup code.", { exact: true }),
  ).toBeVisible();
  assert.equal(await account("session"), null);
  await field("Admin setup code").fill("GAMEDEV-ADMIN");
  await button("Upgrade to Admin").click();
  await expect(
    page.getByRole("heading", { name: "Admin Panel", exact: true }),
  ).toBeVisible();
  assert.equal((await account("session")).email, learnerEmail);
  assert.equal((await account("session")).admin_mode, true);
  assert(
    (await account("adminAudit")).some(
      (row) =>
        row.subject === learnerEmail &&
        row.action === "Promoted to admin with setup code",
    ),
  );

  await page.getByRole("button", { name: "App Settings", exact: true }).click();
  await page
    .getByLabel("New admin setup code", { exact: true })
    .fill(rotatedCode);
  await page
    .getByLabel("Confirm admin setup code", { exact: true })
    .fill(rotatedCode);
  await page
    .getByRole("button", { name: "Save setup code", exact: true })
    .click();
  await expect(
    page.getByText("Admin setup code saved.", { exact: true }),
  ).toBeVisible();
  assert.equal((await account("adminEnrollmentStatus")).defaultCode, false);
  await signOut();

  await nav("/signin?tab=admin");
  await button("Create admin account").click();
  await expect(hint).toHaveCount(0);
  await populate("New Admin", newEmail, newPassword);
  await field("Admin setup code").fill("GAMEDEV-ADMIN");
  await button("Create admin account").click();
  await expect(
    dialog.getByText("Incorrect admin setup code.", { exact: true }),
  ).toBeVisible();
  await field("Admin setup code").fill(rotatedCode);
  await button("Create admin account").click();
  await completeSignup();
  assert.equal((await account("session")).email, newEmail);
  await page.getByRole("button", { name: "App Settings", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Turn off admin self-registration",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Turn on admin self-registration",
      exact: true,
    }),
  ).toBeVisible();
  await account("adminCreate", {
    name: "Unprivileged",
    email: disabledEmail,
    password: learnerPassword,
    role: "free",
  });
  await account("adminCreate", {
    name: "Admin Managed",
    email: "managed@admin-upgrade.test",
    password: newPassword,
    role: "admin",
  });
  await signOut();

  await beginAdminSignIn(disabledEmail, learnerPassword);
  await expect(
    dialog.getByText(/Admin self-registration is off/),
  ).toBeVisible();
  await expect(button("Create admin account")).toHaveCount(0);
  assert.equal(await account("session"), null);
  await assert.rejects(
    account("upgradeAdmin", {
      email: disabledEmail,
      password: learnerPassword,
      setupCode: rotatedCode,
    }),
    /self-registration is off/,
  );
  await assert.rejects(
    account("registerAdmin", {
      name: "Blocked",
      email: "blocked@admin-upgrade.test",
      password: newPassword,
      setupCode: rotatedCode,
    }),
    /self-registration is off/,
  );
  assert.equal(
    await page.evaluate(() => window.adminUpgradeFixture),
    "same-document",
  );
  console.log(
    "PASS Windows native first-admin setup, default hint, upgrade prompt, focus and read-only identity, credential checks, instant promotion, code rotation, separate registration, disabling both self-service routes, and admin-only creation.",
  );
} finally {
  await browser?.close();
}
