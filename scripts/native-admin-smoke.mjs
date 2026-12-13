import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
const port = process.argv[2] ?? "19286";
const adminEmail = "design-admin@test.app";
const learnerEmail = "design-learner@test.app";
const adminPassword = "fixture-admin-password-070";
let browser;
try {
  for (let attempt = 0; attempt < 35 && !browser; attempt++) {
    try {
      browser = await chromium.connectOverCDP("http://127.0.0.1:" + port, {
        timeout: 600,
      });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  assert(browser, "Expected an isolated Windows WebView.");
  let page;
  for (let attempt = 0; attempt < 35 && !page; attempt++) {
    page = browser
      .contexts()
      .flatMap((context) => context.pages())
      .find((tab) => tab.url().includes("tauri.localhost"));
    if (!page) await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert(page);
  const invoke = (name, args) =>
    page.evaluate(
      ([name, args]) => window.__TAURI_INTERNALS__.invoke(name, args),
      [name, args],
    );
  assert.match(
    (await invoke("local_support", { action: "diagnostics", data: {} })).path,
    /session-smoke-070/,
  );
  const action = (action, data = {}) =>
    invoke("local_account", { action, data });
  const route = (path) =>
    page.evaluate((path) => {
      location.hash = path;
    }, path);
  const dialog = page.getByRole("dialog", { name: "Local account sign-in" });
  const sidebar = page.getByRole("navigation", { name: "Main navigation" });
  const adminLink = sidebar.getByRole("link", { name: "Admin", exact: true });
  const marker = () =>
    expect
      .poll(() => page.evaluate(() => window.nativeAdminMarker))
      .toBe("same-document");
  await page.evaluate(() => {
    window.nativeAdminMarker = "same-document";
  });
  if (process.argv[3] === "publishing") {
    if (await action("session")) await action("signout");
    await expect(
      page
        .locator(".titlebar")
        .getByRole("link", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await route("/signin?tab=admin");
    await dialog.getByLabel("Username or email").fill(adminEmail);
    await dialog.getByLabel("Password", { exact: true }).fill(adminPassword);
    await dialog
      .getByRole("button", { name: "Sign in as Admin", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Admin Panel" }),
    ).toBeVisible();
    await expect(adminLink).toBeVisible();
    await page.getByRole("button", { name: "Glossary", exact: true }).click();
    await page.getByLabel("Record ID").fill("verification-term");
    await page.getByLabel("term", { exact: true }).fill("Verification Term");
    await page
      .locator("label")
      .filter({ hasText: "definition" })
      .locator("textarea")
      .fill("A term published in an isolated test.");
    await page.getByRole("button", { name: "Save draft" }).click();
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await sidebar.getByRole("link", { name: "Glossary", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Verification Term", exact: true }),
    ).toBeVisible();
    await sidebar.getByRole("link", { name: "Admin", exact: true }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page
      .getByRole("button", { name: "Save Changes", exact: true })
      .click();
    await expect(
      page.getByText("Changes saved on this device.", { exact: true }),
    ).toBeVisible();
    const data = await invoke("local_content", { action: "read" });
    assert.equal(
      data.content.glossary["verification-term"].term,
      "Verification Term",
    );
    if (process.argv[4])
      await page.screenshot({ path: process.argv[4], animations: "disabled" });
    await route("/settings?tab=Display");
    const originalWidth = await page.evaluate(() => window.innerWidth);
    const nextWidth = originalWidth === 960 ? 1040 : 960;
    await page.getByLabel("Custom width (px)").fill(String(nextWidth));
    await page.getByLabel("Custom height (px)").fill("720");
    await page
      .getByRole("button", { name: "Apply Changes", exact: true })
      .click();
    await expect
      .poll(() =>
        page.evaluate(
          (width) => Math.abs(window.innerWidth - width),
          nextWidth,
        ),
      )
      .toBeLessThan(3);
    await page.getByRole("button", { name: "Revert to Defaults" }).click();
    await expect(page.getByLabel("Resolution Preset")).toHaveValue("fit");
    await expect
      .poll(() =>
        page.evaluate(
          (width) => Math.abs(window.innerWidth - width),
          originalWidth,
        ),
      )
      .toBeLessThan(3);
    await marker();
    console.log(
      "PASS Admin-tab sign-in opened the Dashboard, glossary draft preview worked across pages, Save Changes published to SQLite, and native window resizing and reset worked.",
    );
    process.exitCode = 0;
  } else {
    await expect(
      dialog.getByRole("heading", { name: "Create the first admin account" }),
    ).toBeVisible();
    await dialog.getByLabel("Name", { exact: true }).fill("Design Admin");
    await dialog.getByLabel("Username or email").fill(adminEmail);
    await dialog
      .getByLabel("New password", { exact: true })
      .fill(adminPassword);
    await dialog.getByLabel("Confirm password").fill(adminPassword);
    await dialog
      .getByRole("button", {
        name: "Create the first admin account",
        exact: true,
      })
      .click();
    await dialog.getByRole("button", { name: "I saved the code" }).click();
    await expect(
      page.getByRole("heading", { name: "Admin Panel" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Daily activity" }),
    ).toBeVisible();
    await expect(adminLink).toBeVisible();
    await marker();
    const admin = await action("session");
    await assert.rejects(
      action("delete", { current: adminPassword }),
      /account you’re signed in with/,
    );
    const learnerPassword = "native-fixture-learner-password";
    const learner = await action("adminCreate", {
      password: learnerPassword,
      name: "Design Learner",
      email: learnerEmail,
      role: "free",
    });
    assert(learner.recoveryCode);
    await page.getByRole("button", { name: "Users", exact: true }).click();
    await expect(page.getByText(learnerEmail, { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "App Settings", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Admin audit log" }),
    ).toBeVisible();
    await expect(page.getByText("Created user", { exact: true })).toBeVisible();
    await route("/settings?tab=Account");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(adminLink).toHaveCount(0);
    await route("/signin?tab=admin");
    await dialog.getByLabel("Username or email").fill(learnerEmail);
    await dialog.getByLabel("Password", { exact: true }).fill(learnerPassword);
    await dialog
      .getByRole("button", { name: "Sign in as Admin", exact: true })
      .click();
    await expect(
      dialog.getByRole("heading", {
        name: "Make this account an admin",
        exact: true,
      }),
    ).toBeVisible();
    assert.equal(await action("session"), null);
    await assert.rejects(
      invoke("local_content", { action: "editor" }),
      /Administrator access/,
    );
    await dialog.getByRole("button", { name: "User", exact: true }).click();
    await dialog.getByLabel("Username or email").fill(adminEmail);
    await dialog.getByLabel("Password", { exact: true }).fill(adminPassword);
    await dialog.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(adminLink).toHaveCount(0);
    assert.equal((await action("session")).admin_mode, false);
    await assert.rejects(action("adminUsers"), /Administrator access/);
    await page.getByLabel("Design Admin account").click();
    await page.getByRole("link", { name: "Switch to Admin mode" }).click();
    await dialog.getByLabel("Password", { exact: true }).fill(adminPassword);
    await dialog
      .getByRole("button", { name: "Sign in as Admin", exact: true })
      .click();
    await expect(adminLink).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Admin Panel" }),
    ).toBeVisible();
    await route("/settings");
    const fields = page.getByLabel("Resolution Preset");
    await expect(fields).toHaveValue("fit");
    await expect(page.getByLabel("Window Mode")).toHaveValue("Windowed");
    assert.equal((await action("session")).id, admin.id);
    await marker();
    console.log(
      "PASS first admin setup, last admin protection, dashboard, user creation and audit, upgrade prompt, backend authorization, User-mode sign-in, Admin reauthentication, and Settings defaults.",
    );
  }
} finally {
  await browser?.close();
}
