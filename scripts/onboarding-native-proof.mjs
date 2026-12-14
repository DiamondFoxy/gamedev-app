import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
const browser = await chromium.connectOverCDP("http://127.0.0.1:19312");
try {
  const page = browser
    .contexts()
    .flatMap((context) => context.pages())
    .find((tab) => tab.url().includes("tauri.localhost"));
  if (!page) throw Error("No isolated onboarding test window.");
  const invoke = (command, args) =>
    page.evaluate(
      ([name, data]) => window.__TAURI_INTERNALS__.invoke(name, data),
      [command, args],
    );
  const diagnostic = await invoke("local_support", {
    action: "diagnostics",
    data: {},
  });
  if (!String(diagnostic.path).includes("onboarding-audit"))
    throw Error(
      "The native app must use the isolated onboarding test profile.",
    );
  const auth = (action, data = {}) => invoke("local_account", { action, data });
  const route = (target) =>
    page.evaluate((value) => {
      window.location.hash = value;
    }, target);
  const dir = "MVP_Evidence/onboarding";
  await mkdir(dir, { recursive: true });
  const guide = page.getByRole("button", { name: "Skip guide" });
  if (await guide.isVisible()) await guide.click();
  if (await auth("session")) await auth("signout");
  if (!(await auth("adminEnrollmentStatus")).enabled) {
    const fixture = "Local-Onboarding-Audit-Admin";
    const replacement = fixture + "-Changed";
    const email = "admin@test.app";
    try {
      await auth("signin", {
        email,
        password: replacement,
        remember: false,
        admin: true,
      });
    } catch {
      await auth("signin", { email, password: fixture, remember: false });
      await auth("change", { current: fixture, password: replacement });
      await auth("signout");
      await auth("signin", {
        email,
        password: replacement,
        remember: false,
        admin: true,
      });
    }
    await auth("adminSelfRegistration", { enabled: true });
    await auth("signout");
  }

  await page.reload();
  await route("/signin");
  const dialog = page.getByRole("dialog");
  for (const tab of ["User", "Admin"]) {
    await dialog.getByRole("button", { name: tab, exact: true }).click();
    for (const provider of ["Google", "GitHub"])
      await expect(
        dialog.getByRole("button", { name: "Continue with " + provider }),
      ).toBeVisible();
    await page.screenshot({
      path: dir + "/native-" + tab.toLowerCase() + "-sign-in.png",
    });
  }
  const password = "Local-Audit-Only-" + crypto.randomUUID();
  const email =
    "onboarding-" + crypto.randomUUID().slice(0, 8) + "@example.test";
  await auth("signup", {
    name: "Onboarding QA",
    email,
    password,
    remember: false,
  });
  await auth("signout");
  await page.reload();
  await route("/signin?tab=admin");
  await dialog.getByRole("button", { name: "Admin", exact: true }).click();
  await dialog.getByLabel("Username or email").fill(email);
  await dialog.getByLabel("Password", { exact: true }).fill(password);
  await dialog.getByRole("button", { name: "Sign in as Admin" }).click();
  await expect(
    dialog.getByRole("heading", { name: "Make this account an admin" }),
  ).toBeVisible();
  await dialog.getByLabel("Password", { exact: true }).fill(password);
  await dialog.getByRole("button", { name: "Upgrade to Admin" }).click();
  await expect(
    page.getByRole("heading", { name: "Admin Panel" }),
  ).toBeVisible();
  await expect.poll(async () => (await auth("session"))?.admin_mode).toBe(true);
  await auth("adminSelfRegistration", { enabled: false });
  await auth("signout");
  const second =
    "onboarding-" + crypto.randomUUID().slice(0, 8) + "@example.test";
  await auth("signup", {
    name: "Onboarding QA",
    email: second,
    password,
    remember: false,
  });
  await auth("signout");
  await expect(
    auth("signin", { email: second, password, remember: false, admin: true }),
  ).rejects.toThrow(/self-registration is disabled/i);
  console.log(
    "Both provider buttons verified on both tabs. New account self-promoted and the disabled switch rejected another promotion.",
  );
} finally {
  await browser.close();
}
