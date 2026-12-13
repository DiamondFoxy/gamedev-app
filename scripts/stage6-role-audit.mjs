import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { checkSafeControls } from "./stage6-safe-controls.mjs";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:1421/");
if (base.hostname !== "127.0.0.1" && base.hostname !== "localhost")
  throw Error("Use a local preview for this audit.");
const settings = ["Display", "Appearance", "General", "Account", "About"];
const screens = [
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
  ...settings.map((tab) => "/settings?tab=" + tab),
];
const flows = {
  "/create": ["Platformer", "Play", "Stop", "Sounds", "Visuals"],
  "/create/store": [/Demo purchase \(no payment taken\)/],
  "/pro": [/Yearly/, "Monthly"],
};
const role = "Guest";
const results = [];
const output = "MVP_Evidence";
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  await page.addInitScript(() =>
    localStorage.setItem("gamedev:first-guide:v1", "{}"),
  );
  let warnings = [];
  page.on("pageerror", (error) => warnings.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") warnings.push(msg.text());
  });
  const go = (path) => page.goto(new URL("#" + path, base).href);
  for (const theme of ["dark", "light"]) {
    await go("/settings?tab=Appearance");
    const themeToggle = page.getByRole("button", {
      name: theme === "light" ? "Light" : "Dark",
      exact: true,
    });
    if (await themeToggle.count()) await themeToggle.click();
    else {
      const toggle = page
        .locator(".titlebar")
        .getByRole("button", { name: /theme/i });
      await expect(toggle).toBeVisible();
      const current = await page.locator("html").getAttribute("data-theme");
      if (current !== theme) await toggle.click();
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    for (const screen of screens) {
      warnings = [];
      await go(screen);
      await page
        .locator("main h1, main h2, [role=dialog] h2, [role=dialog] h1")
        .first()
        .waitFor({ state: "visible", timeout: 5000 })
        .catch(() => undefined);
      const tested = [];
      const failures = [];
      for (const name of flows[screen] ?? []) {
        const button = page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first();
        if (await button.isVisible()) {
          try {
            await button.click({ timeout: 2000 });
            tested.push(
              (await button.textContent().catch(() => ""))?.trim() ||
                (typeof name === "string"
                  ? name
                  : name.source.replaceAll("\\", "")),
            );
          } catch {
            failures.push(String(name));
          }
        } else failures.push(String(name));
      }
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      const safeControls = await checkSafeControls(page);
      results.push({
        role,
        theme,
        screen,
        tested: [...new Set([...tested, ...safeControls.tested])],
        failures: [...new Set([...failures, ...safeControls.failures])],
        skipped: safeControls.skipped,
        console: warnings,
        accessibility: axe.violations
          .filter(
            (item) =>
              item.id !== "color-contrast" &&
              ["serious", "critical"].includes(item.impact),
          )
          .map(({ id }) => id),
        contrast: axe.violations
          .filter((item) => item.id === "color-contrast")
          .flatMap((item) => item.nodes.map((node) => node.target.join(" "))),
      });
    }
  }
} finally {
  await browser.close();
  await mkdir(output, { recursive: true });
  await writeFile(
    output + "/role-audit-guest.json",
    JSON.stringify(results, null, 2),
  );
}
