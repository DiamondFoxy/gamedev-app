import release from "../package.json" with { type: "json" };
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

test("a support ticket can be saved, copied and reopened offline", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#/help/contact");
  await page.getByLabel("Name", { exact: true }).fill("Local Learner");
  await page.getByLabel("Email", { exact: true }).fill("learner@example.test");
  await page.getByLabel("Topic", { exact: true }).fill("Saving progress");
  await page
    .getByLabel("Message", { exact: true })
    .fill("My practice lesson remains open.");
  await page
    .getByLabel("Screenshot (optional)")
    .setInputFiles(
      fileURLToPath(new URL("../public/icon-192.png", import.meta.url)),
    );
  await expect(
    page.getByRole("img", { name: "Screenshot preview" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save ticket", exact: true }).click();
  const heading = page.getByRole("heading", { name: /^Ticket GDQ-/ });
  await expect(heading).toBeVisible();
  const ticket = await heading.textContent();
  await expect(page.getByText("Status · Saved locally")).toBeVisible();
  await page.getByRole("button", { name: "Copy message", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("My practice lesson remains open.");
  await page.reload();
  await page
    .getByRole("button", {
      name: new RegExp("Saving progress · " + ticket!.slice(7)),
    })
    .click();
  await expect(
    page.getByRole("heading", { name: ticket!, exact: true }),
  ).toBeVisible();
});

test("help search, tour and bug diagnostics work", async ({ page }, info) => {
  await page.goto("/#/help/faq");
  await page
    .getByLabel("Category")
    .selectOption("Installing on Debian/Android");
  await page.screenshot({ path: info.outputPath("install-help.png") });
  await page.getByLabel("Category").selectOption("");
  await page.getByLabel("Search help articles").fill("recovery code");
  await expect(
    page.getByText("Reset a password with your recovery code", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Getting Started", exact: true })
    .click();
  await page.getByRole("button", { name: "Start guided tour" }).click();
  const tour = page.getByLabel("Guided tour");
  await expect(
    tour.getByRole("heading", { name: "Home", exact: true }),
  ).toBeVisible();
  await tour.getByRole("button", { name: "Next", exact: true }).click();
  await expect(
    tour.getByRole("heading", { name: "Learning Paths", exact: true }),
  ).toBeVisible();
  await tour.getByRole("button", { name: "Exit tour" }).click();
  await page.getByRole("link", { name: "Report a Bug", exact: true }).click();
  await expect(
    page.getByLabel("Review the device details that will be included"),
  ).toHaveValue(
    new RegExp("App version: " + release.version.replaceAll(".", "\\.")),
  );
});
