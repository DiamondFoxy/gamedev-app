import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const firstEmail = "first@password-admin.test";
const learnerEmail = "learner@password-admin.test";
const separateEmail = "separate@password-admin.test";
const blockedEmail = "blocked@password-admin.test";
const password = "fixture-password-073";
const accessMessage = "Admin self-registration is disabled on this device.";
const switchLabel = "Allow anyone to become admin";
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
    /session-smoke-073/,
  );
  const account = (action, data = {}) =>
    invoke("local_account", { action, data });
  const nav = (route) =>
    page.evaluate((route) => {
      location.hash = route;
    }, route);
  const dialog = page.getByRole("dialog", { name: "Local account sign-in" });
  const titleBar = page.locator(".titlebar");
  const heading = (name) => dialog.getByRole("heading", { name, exact: true });
  const button = (name) => dialog.getByRole("button", { name, exact: true });
  const field = (name) => dialog.getByLabel(name, { exact: true });
  const settings = () =>
    page.getByRole("button", { name: "App Settings", exact: true }).click();
  const registrationSwitch = page.getByRole("switch", { name: switchLabel });
  await page.evaluate(() => {
    window.adminPasswordFixture = "same-document";
  });

  async function populate(name, email) {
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
  async function beginAdminSignIn(email) {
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

  await expect(heading("Create the first admin account")).toBeVisible();
  await expect(dialog.getByLabel(/setup code/i)).toHaveCount(0);
  await populate("First Admin", firstEmail);
  await button("Create the first admin account").click();
  await completeSignup();
  await settings();
  await expect(registrationSwitch).toBeChecked();
  await expect(page.getByText(/change admin setup code/i)).toHaveCount(0);
  await account("adminCreate", {
    name: "Learner",
    email: learnerEmail,
    password,
    role: "free",
  });
  const learner = (await account("adminUsers")).find(
    (user) => user.email === learnerEmail,
  );
  await signOut();

  await beginAdminSignIn(learnerEmail);
  await expect(heading("Make this account an admin")).toBeVisible();
  await expect(field("Username or email")).toHaveValue(learnerEmail);
  await expect(field("Username or email")).not.toBeEditable();
  await expect(field("Password")).toBeFocused();
  await expect(dialog.getByLabel(/setup code/i)).toHaveCount(0);
  assert.equal(await account("session"), null);
  await field("Password").fill("incorrect-password");
  await button("Upgrade to Admin").click();
  await expect(dialog.getByText(/Wrong username or credentials/)).toBeVisible();
  await field("Password").fill(password);
  await button("Upgrade to Admin").click();
  await expect(
    page.getByRole("heading", { name: "Admin Panel", exact: true }),
  ).toBeVisible();
  assert.equal((await account("session")).id, learner.id);
  assert.equal((await account("session")).admin_mode, true);
  assert(
    (await account("adminAudit")).some(
      (row) =>
        row.subject === learnerEmail && row.action === "Self-upgraded to admin",
    ),
  );
  await signOut();

  await nav("/signin?tab=admin");
  await button("Create admin account").click();
  await expect(dialog.getByLabel(/setup code/i)).toHaveCount(0);
  await populate("Separate Admin", separateEmail);
  await button("Create admin account").click();
  await completeSignup();
  assert.equal((await account("session")).email, separateEmail);

  await settings();
  await registrationSwitch.click();
  await expect(registrationSwitch).not.toBeChecked();
  await expect(
    page.getByText("Only existing admins can add or promote admins.", {
      exact: true,
    }),
  ).toBeVisible();
  assert.equal((await account("adminEnrollmentStatus")).enabled, false);
  await account("adminCreate", {
    name: "Blocked",
    email: blockedEmail,
    password,
    role: "free",
  });
  await account("adminCreate", {
    name: "Managed Admin",
    email: "managed@password-admin.test",
    password,
    role: "admin",
  });
  await signOut();

  await beginAdminSignIn(blockedEmail);
  await expect(dialog.getByText(accessMessage, { exact: true })).toBeVisible();
  assert.equal(await account("session"), null);
  await button("Create admin account").click();
  await expect(heading("Create admin account")).toBeVisible();
  await expect(dialog.getByText(accessMessage, { exact: true })).toBeVisible();
  await expect(field("New password")).toHaveCount(0);
  await assert.rejects(
    account("upgradeAdmin", { email: blockedEmail, password }),
    /Admin self-registration is disabled on this device./,
  );
  await assert.rejects(
    account("registerAdmin", {
      name: "Unauthorised",
      email: "no@password-admin.test",
      password,
    }),
    /Admin self-registration is disabled on this device./,
  );
  await assert.rejects(
    account("adminSelfRegistration", { enabled: true }),
    /Administrator access required/,
  );
  assert.equal(
    await page.evaluate(() => window.adminPasswordFixture),
    "same-document",
  );
  console.log(
    "PASS first-admin setup, password-only upgrade and creation, exact disabled message, rejected disabled IPC attempts, and admin-managed creation without restarting.",
  );
} finally {
  await browser?.close();
}
