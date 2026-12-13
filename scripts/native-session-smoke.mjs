import { chromium, expect } from "@playwright/test";

const [stage, port = "19285"] = process.argv.slice(2);
const user = "offline-smoke@test.app";
const password = "test-only-credential-" + port;
const ticketTopic = "Session smoke support ticket";
let browser;
for (let attempt = 0; attempt < 20 && !browser; attempt++) {
  try {
    browser = await chromium.connectOverCDP("http://127.0.0.1:" + port, {
      timeout: 1500,
    });
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}
if (!browser) throw new Error("The test WebView did not start.");
try {
  let page;
  for (let i = 0; i < 20 && !page; i++) {
    page = browser
      .contexts()
      .flatMap((context) => context.pages())
      .find((tab) => tab.url().includes("tauri.localhost"));
    if (!page) await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!page)
    throw new Error(
      "No native application tab. Observed: " +
        browser
          .contexts()
          .flatMap((context) => context.pages())
          .map((page) => page.url())
          .join(", "),
    );
  await expect(page.locator("header.titlebar")).toBeAttached({
    timeout: 18000,
  });
  const isolated = await page.evaluate(async () => {
    const data = await window.__TAURI_INTERNALS__.invoke("local_support", {
      action: "diagnostics",
      data: {},
    });
    return String(data.path).includes("com.gamedev.learning.session-smoke");
  });
  if (!isolated)
    throw new Error(
      "The test requires its own app identifier and data folder.",
    );
  const go = async (path) =>
    page.evaluate((path) => {
      window.location.hash = "#" + path;
    }, path);
  const session = () =>
    page.evaluate(async () => {
      const value = await window.__TAURI_INTERNALS__.invoke("local_account", {
        action: "session",
        data: {},
      });
      return value?.email ?? null;
    });
  if (stage === "signup") {
    await go("/signin");
    await page
      .getByRole("button", { name: "Create a local account", exact: true })
      .click();
    await expect(
      page.getByRole("checkbox", { name: "Keep me signed in" }),
    ).toBeChecked();
    await page.getByLabel("Name", { exact: true }).fill("Offline Smoke Tester");
    await page.getByLabel("Username or email").fill(user);
    await page.getByLabel("New password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Create an account", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Save your recovery code" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "I saved the code" }).click();
    await expect.poll(session).toBe(user);
    await go("/help/contact");
    await page.getByLabel("Name", { exact: true }).fill("Offline Smoke Tester");
    await page.getByLabel("Email", { exact: true }).fill(user);
    await page.getByLabel("Topic", { exact: true }).fill(ticketTopic);
    await page
      .getByLabel("Message", { exact: true })
      .fill("Persist this ticket across a native restart.");
    await page
      .getByRole("button", { name: "Save ticket", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: /Ticket GDQ-/ }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.__TAURI_INTERNALS__
            .invoke("local_support", { action: "mine", data: {} })
            .then((rows) => rows.length),
        ),
      )
      .toBe(1);
    console.log("Native sign-up saved an account, session and support ticket.");
  } else if (stage === "resume") {
    await expect.poll(session).toBe(user);
    await expect(page).toHaveURL(/#\/help\/contact$/);
    await expect(
      page.getByRole("button", { name: /Session smoke support ticket/ }),
    ).toBeVisible();
    await go("/admin");
    const ticket = page
      .locator("details")
      .filter({ has: page.getByText(ticketTopic, { exact: false }) });
    await ticket.locator("summary").click();
    await ticket.getByRole("button", { name: "Answer ticket" }).click();
    await ticket.getByLabel("Reply").fill("Local support answer.");
    await ticket.getByRole("button", { name: "Mark resolved" }).click();
    await expect(
      page.getByText(ticketTopic + " · Resolved", { exact: true }),
    ).toBeVisible();
    await go("/settings?tab=Account");
    await page
      .getByRole("button", { name: "Sign out of all sessions", exact: true })
      .click();
    await expect.poll(session).toBe(null);
    await go("/signin");
    await expect(page.getByLabel("Username or email")).toHaveValue(user);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("checkbox", { name: "Keep me signed in" }).uncheck();
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect.poll(session).toBe(user);
    console.log(
      "Windows restart restored the session, last page and ticket; admin replied and resolved it; opt-out login succeeded.",
    );
  } else if (stage === "opt-out") {
    await expect.poll(session).toBe(null);
    await go("/signin");
    await expect(page.getByLabel("Username or email")).toHaveValue(user);
    console.log(
      "After a second process restart, the opt-out session was gone and recent email remained.",
    );
  } else throw new Error("Choose signup, resume, or opt-out.");
} finally {
  await browser.close();
}
