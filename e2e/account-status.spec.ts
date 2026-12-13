import { expect, test } from "@playwright/test";

test("browser guests learn without account services", async ({ page }) => {
  await page.goto("/#/signin");
  await expect(
    page.getByText(/Local accounts are available in the installed app/),
  ).toBeVisible();
  await page.getByRole("link", { name: "Continue as guest" }).click();
  await expect(
    page.getByRole("heading", { name: "Learning Paths" }),
  ).toBeVisible();
  await page.goto("/#/settings?tab=About");
  await expect(
    page.getByRole("heading", { name: "Device storage" }),
  ).toBeVisible();
});

test("Free theme presets apply instantly and survive a reload", async ({
  page,
}) => {
  await page.goto("/#/settings?tab=Appearance");
  await expect(
    page.getByRole("button", { name: "Cyber Neon · Pro" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Ocean Blue", exact: true }).click();
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(19, 35, 58)",
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Ocean Blue", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("guest activity is written to IndexedDB after a lesson check", async ({
  page,
}) => {
  await page.goto("/#/lesson/unity-2d-starter-path-1");
  await page.getByRole("radio", { name: /Create a 2D scene/ }).check();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  const read = () =>
    page.evaluate(
      () =>
        new Promise<string>((resolve, reject) => {
          const open = indexedDB.open("game-learning", 1);
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const read = db
              .transaction("state")
              .objectStore("state")
              .get("guest-learning");
            read.onerror = () => reject(read.error);
            read.onsuccess = () => {
              resolve(read.result ?? "");
              db.close();
            };
          };
        }),
    );
  await expect.poll(read).toContain("unity-2d-starter-path-1:step:0");
  await page.reload();
  await expect.poll(read).toContain("unity-2d-starter-path-1:step:0");
});
