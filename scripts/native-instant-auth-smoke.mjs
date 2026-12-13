import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const [stage, port = "19285"] = process.argv.slice(2);
const password = "native-smoke-only-430";
const admin = "instant-admin@test.app";
const learner = "instant-learner@test.app";
const freeLesson = "/lesson/unity-2d-starter-path-1";
const proLesson = "/lesson/unreal-engine-5-blueprints-1";

let browser;
try {
  for (let attempt = 0; attempt < 40 && !browser; attempt++) {
    try {
      browser = await chromium.connectOverCDP("http://127.0.0.1:" + port, {
        timeout: 800,
      });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  assert(browser, "The native WebView must be running.");
  let page;
  for (let attempt = 0; attempt < 30 && !page; attempt++) {
    page = browser
      .contexts()
      .flatMap((context) => context.pages())
      .find((page) => page.url().includes("tauri.localhost"));
    if (!page) await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert(page, "The native app route must be open.");
  await expect(page.locator(".titlebar")).toBeAttached({ timeout: 15000 });
  const invoke = (command, args) =>
    page.evaluate(
      ([command, args]) => window.__TAURI_INTERNALS__.invoke(command, args),
      [command, args],
    );
  const data = await invoke("local_support", {
    action: "diagnostics",
    data: {},
  });
  assert.match(data.path, /com\.gamedev\.learning\.session-smoke-060/);
  const action = (action, data = {}) =>
    invoke("local_account", { action, data });
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const signIn = page
    .locator("header.titlebar")
    .getByRole("link", { name: "Sign in" });
  const account = page
    .locator("header.titlebar")
    .getByRole("link", { name: /Account/ });
  const adminLink = nav.getByRole("link", { name: "Admin", exact: true });
  const sidebar = page.locator("aside.sidebar");
  const route = async (value) => {
    await page.evaluate((value) => {
      window.location.hash = value;
    }, value);
  };
  const sameDocument = async () =>
    expect
      .poll(() => page.evaluate(() => window.authSmoke))
      .toBe("same-document");
  async function signUp(email, name) {
    await page.getByRole("button", { name: "Create a local account" }).click();
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Username or email").fill(email);
    await page.getByLabel("New password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Create an account", exact: true })
      .click();
    await expect(account).toBeVisible();
    await expect(
      page.getByText("Signed in as " + name + ". Your progress was saved."),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Save your recovery code" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "I saved the code" }).click();
    await sameDocument();
  }
  async function signInAs(email) {
    await page.getByLabel("Username or email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(account).toBeVisible();
    await sameDocument();
  }
  async function signOut() {
    await account.click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(signIn).toBeVisible();
    await expect(adminLink).toHaveCount(0);
    await expect(page).toHaveURL(/#\/settings\?tab=Account$/);
    await sameDocument();
  }

  if (stage === "pending") {
    await page.evaluate(() => {
      window.authSmoke = "same-document";
    });
    if (await account.isVisible()) await signOut();
    const lab = "/code-lab?track=web";
    await route(freeLesson);
    await page.getByRole("radio", { name: /Create a 2D scene/ }).check();
    await page
      .getByRole("button", { name: "Check answer", exact: true })
      .click();
    await expect(page.getByRole("button", { name: "Next step" })).toBeEnabled();
    await route(lab);
    await page.getByLabel("Snippet name").fill("Queued native smoke snippet");
    await page.getByRole("button", { name: "Sign in and save" }).click();
    await signInAs(learner);
    await expect(page).toHaveURL(/#\/code-lab\?track=web$/);
    await page.getByRole("link", { name: "My Code" }).click();
    await expect(
      page.getByRole("heading", { name: "Queued native smoke snippet" }),
    ).toBeVisible();
    const progress = await invoke("local_profile_snapshot", {
      owner: (await action("session")).id,
    });
    assert.equal(
      Object.keys(JSON.parse(progress["guest-learning"]).state.activities)
        .length,
      1,
    );
    console.log(
      "PASS guest lesson progress merged into an existing account and the queued Code Lab save completed after sign-in.",
    );
  } else if (stage === "resume") {
    await expect(account).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/#\/lesson\/unreal-engine-5-blueprints-1$/);
    await expect(page.getByRole("heading", { name: "Pro lesson" })).toHaveCount(
      0,
    );
    assert.equal((await action("session")).email, learner);
    console.log("PASS restart restored signed-in account and open Pro lesson.");
  } else {
    await page.evaluate(() => {
      window.authSmoke = "same-document";
    });
    await route(freeLesson);
    await page.getByRole("radio", { name: /Create a 2D scene/ }).check();
    await page
      .getByRole("button", { name: "Check answer", exact: true })
      .click();
    await expect(page.getByRole("button", { name: "Next step" })).toBeEnabled();
    await signIn.click();
    await signUp(admin, "Instant Administrator");
    await expect(adminLink).toBeVisible();
    await expect(page).toHaveURL(new RegExp(freeLesson + "$"));
    assert.equal(
      Object.keys(
        JSON.parse(
          (
            await invoke("local_profile_snapshot", {
              owner: (await action("session")).id,
            })
          )["guest-learning"],
        ).state.activities,
      ).length,
      1,
    );
    await nav.getByRole("link", { name: "Rewards", exact: true }).click();
    await page.getByRole("button", { name: "Claim Daily Reward" }).click();
    await expect(sidebar).not.toContainText("0 Gems");
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await signOut();

    await route(proLesson);
    await page
      .getByRole("link", { name: "Sign in to open this lesson" })
      .click();
    await signUp(learner, "Instant Learner");
    await expect(page).toHaveURL(/unreal-engine-5-blueprints-1$/);
    await expect(
      page.getByRole("heading", { name: "Pro lesson" }),
    ).toBeVisible();
    await expect(sidebar).toContainText("0 Gems");
    await account.click();
    await page.getByRole("button", { name: "Switch account" }).click();
    await signInAs(admin);
    await expect(adminLink).toBeVisible();
    await expect(sidebar).not.toContainText("0 Gems");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page).toHaveURL(/#\/settings\?tab=Account$/);
    const lessons = await invoke("local_profile_snapshot", {
      owner: (await action("session")).id,
    });
    assert.equal(
      Object.keys(JSON.parse(lessons["guest-learning"]).state.activities)
        .length,
      1,
    );

    const accounts = await action("adminUsers");
    await action("adminRole", {
      id: accounts.find(({ email }) => email === learner).id,
      role: "pro",
    });
    await signOut();
    await route(proLesson);
    await page
      .getByRole("link", { name: "Sign in to open this lesson" })
      .click();
    await signInAs(learner);
    await expect(page).toHaveURL(/#\/lesson\/unreal-engine-5-blueprints-1$/);
    await expect(page.getByRole("heading", { name: "Pro lesson" })).toHaveCount(
      0,
    );
    await expect(adminLink).toHaveCount(0);
    await expect(sidebar).toContainText("0 Gems");
    await expect(page.locator("html")).not.toHaveAttribute(
      "data-theme",
      "light",
    );
    await page.waitForTimeout(650); // Wait for the debounced SQLite route write before restart.
    console.log(
      "PASS signup, sign-out, window identity, account switching, separate theme and gems, role refresh and Pro lesson return.",
    );
  }
} finally {
  await browser?.close();
}
