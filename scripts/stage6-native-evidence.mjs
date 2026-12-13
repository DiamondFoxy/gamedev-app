import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { checkSafeControls } from "./stage6-safe-controls.mjs";

const browser = await chromium.connectOverCDP("http://127.0.0.1:19311");
const page = browser
  .contexts()
  .flatMap((context) => context.pages())
  .find((tab) => /tauri\.localhost|127\.0\.0\.1:1428/.test(tab.url()));
if (!page) throw Error("No isolated native audit window.");
await page.goto("http://127.0.0.1:1428/");
const output = "MVP_Evidence/screens";
await mkdir(output, { recursive: true });
const invoke = (command, args) =>
  page.evaluate(
    ([name, params]) => window.__TAURI_INTERNALS__.invoke(name, params),
    [command, args],
  );
const diagnostics = await invoke("local_support", {
  action: "diagnostics",
  data: {},
});
if (!String(diagnostics.path).includes("stage6-audit"))
  throw Error("Start the isolated Stage 6 audit application.");
const route = (target) =>
  page.evaluate((value) => {
    location.hash = value;
  }, target);
const screen = (name) =>
  page.screenshot({
    path: output + "/" + name + ".png",
    animations: "disabled",
  });
const results = [];
let errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error")
    errors.push(
      [message.text(), message.location().url].filter(Boolean).join(" "),
    );
});
const adminTabs = [
  "Dashboard",
  "Users",
  "Content",
  "Glossary",
  "Code Lab",
  "Media Library",
  "Rewards & Shop",
  "Plans & Pricing",
  "Appearance",
  "Support",
  "App Settings",
];
const routes = [
  "/",
  "/create",
  "/create/store",
  "/create/tutorials",
  "/paths",
  "/paths/unity-2d-starter-path",
  "/lesson/unity-2d-starter-path-1",
  "/lesson/unreal-engine-5-blueprints-1",
  "/glossary",
  "/engine",
  "/rewards",
  "/pro",
  "/code-lab",
  "/my-code",
  "/review",
  "/profile",
  "/more",
  "/help",
  "/signin",
  "/signin?tab=admin",
  "/admin",
  "/admin/user-testing",
  ...["Display", "Appearance", "General", "Account", "About"].map(
    (tab) => "/settings?tab=" + tab,
  ),
];
const signIn = async (role) => {
  if (await invoke("local_account", { action: "session", data: {} })) {
    await invoke("local_account", { action: "signout", data: {} });
    await page.reload();
  }
  const password = process.env["SEED_" + role.toUpperCase() + "_PASSWORD"];
  if (!password) throw Error("Supply the isolated seed password for " + role);
  const replacement = password + "-Audit";
  const email = role.toLowerCase() + "@test.app";
  const auth = (action, data = {}) => invoke("local_account", { action, data });
  const admin = role === "Admin";
  try {
    await auth("signin", {
      email,
      password: replacement,
      remember: false,
      admin,
    });
  } catch {
    await auth("signin", { email, password, remember: false });
    await auth("change", { current: password, password: replacement });
    await auth("signout");
    await auth("signin", {
      email,
      password: replacement,
      remember: false,
      admin,
    });
  }
  await page.reload();
  await expect
    .poll(
      async () =>
        (await invoke("local_account", { action: "session", data: {} }))?.role,
    )
    .toBe(role.toLowerCase());
};
try {
  const guide = page.getByRole("button", { name: "Skip guide" });
  if (await guide.isVisible()) await guide.click();
  for (const role of ["Admin", "Free", "Pro"]) {
    await signIn(role);
    await route("/lesson/unreal-engine-5-blueprints-1");
    if (role === "Free") {
      if (
        await page
          .getByRole("heading", { name: "Creator Tier lesson" })
          .isVisible()
      )
        await screen("free-pro-lock");
    }
    if (role === "Pro") {
      await expect(
        page.getByRole("heading", { name: "Intro to UE5 & Blueprints" }),
      ).toBeVisible();
      await screen("pro-unlocked-lesson");
      await route("/create");
      await page
        .getByRole("button", { name: "Platformer", exact: true })
        .last()
        .click();
      await expect(
        page.getByRole("button", { name: /PC \/ Mobile export/ }),
      ).toBeEnabled();
      await screen("pro-export-options");
    }
    if (role === "Admin") {
      for (const tab of [
        "Dashboard",
        "Users",
        "Content",
        "Media Library",
        "Plans & Pricing",
        "Support",
      ]) {
        await route("/admin");
        await page
          .getByRole("navigation", { name: "Admin sections" })
          .getByRole("button", { name: tab, exact: true })
          .click();
        await screen("admin-" + tab.toLowerCase().replaceAll(/[^a-z]+/g, "-"));
      }
      await route("/admin/user-testing?demo=1");
      await expect(
        page.getByRole("heading", { name: "User testing results" }),
      ).toBeVisible();
      if (
        await page
          .getByRole("heading", { name: "Demo data", exact: true })
          .isVisible()
      )
        await screen("admin-user-testing-demo");
      await route("/");
      await page
        .getByRole("button", { name: "Edit mode", exact: true })
        .click();
      await page.getByText("Replace photo", { exact: true }).first().waitFor();
      await screen("admin-edit-replace-photo");
      await page
        .getByRole("button", { name: "Edit name", exact: true })
        .first()
        .press("Enter");
      await page
        .getByLabel("Draft name")
        .fill("Game Dev Learning · local draft");
      await screen("admin-edit-text");
      await page
        .getByRole("button", { name: "Save draft", exact: true })
        .first()
        .click();
      await page
        .getByLabel("Replace hero photo", { exact: true })
        .setInputFiles("src-tauri/icons/128x128.png");
      await page
        .getByRole("button", { name: "Preview", exact: true })
        .first()
        .click();
      await expect(
        page.getByText("Private draft preview", { exact: true }),
      ).toBeVisible();
      await screen("admin-replacement-photo");
      await page
        .getByRole("button", { name: "Edit mode", exact: true })
        .click();
    }
    for (const theme of ["dark", "light"]) {
      await route("/");
      const themeToggle = page.getByRole("button", { name: "Toggle theme" });
      if (
        ((await page.locator("html").getAttribute("data-theme")) ===
          "light") !==
        (theme === "light")
      )
        await themeToggle.click();
      for (const target of [
        ...routes,
        ...(role === "Admin"
          ? adminTabs.map((tab) => "/admin?section=" + encodeURIComponent(tab))
          : []),
      ]) {
        errors = [];
        await route(target);
        await page
          .locator("main h1, main h2")
          .first()
          .waitFor({ timeout: 3000 })
          .catch(() => undefined);
        const section = new URLSearchParams(target.split("?")[1]).get(
          "section",
        );
        if (section && role === "Admin") {
          await page
            .getByRole("navigation", { name: "Admin sections" })
            .getByRole("button", { name: section, exact: true })
            .click();
        }
        const controls = await checkSafeControls(page);
        const audit = await new AxeBuilder({ page })
          .setLegacyMode(true)
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        results.push({
          role,
          theme,
          screen: target,
          ...controls,
          console: errors,
          accessibility: audit.violations
            .filter(
              (item) =>
                item.id !== "color-contrast" &&
                ["serious", "critical"].includes(item.impact),
            )
            .map(({ id }) => id),
          contrast: audit.violations
            .filter((item) => item.id === "color-contrast")
            .flatMap((issue) =>
              issue.nodes.map((node) => node.target.join(" ")),
            ),
        });
      }
    }
  }
} finally {
  await writeFile(
    "MVP_Evidence/role-audit-native.json",
    JSON.stringify(results, null, 2),
  );
}
