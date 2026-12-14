import { writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";

const target = process.argv[2] ?? "0.9.1";
const url = "https://diamondfoxy.github.io/gamedev-content/";
const about = url + "#/settings?tab=About";
const browser = await chromium.launch();
const options = { viewport: { width: 1440, height: 1000 } };
const showAbout = async (page) => {
  const skip = page.getByRole("button", { name: "Skip guide" });
  if (await skip.isVisible()) await skip.click();
  await page.goto(about);
  await expect(
    page.getByRole("heading", { name: "About", exact: true }),
  ).toBeVisible();
};
const version = (page) => page.getByText(/Version \d+\.\d+\.\d+ · web/);
try {
  const old = await browser.newPage(options);
  await old.goto(url);
  await showAbout(old);
  const initial = await version(old).textContent();
  if (initial.includes(target))
    throw Error(
      "The target is already live. A warm pre-deployment page is needed.",
    );
  await old.screenshot({
    path: "MVP_Evidence/screens/about-before-update.png",
  });
  console.log("Warm browser: " + initial);
  const fresh = await browser.newPage(options);
  await fresh.route("**/*", (route) =>
    route.continue({
      headers: { ...route.request().headers(), "cache-control": "no-cache" },
    }),
  );
  for (const attempt of Array.from({ length: 80 }, (_, index) => index)) {
    await fresh.goto(url + "?deployment-check=" + attempt);
    await showAbout(fresh);
    if ((await version(fresh).textContent()).includes(target)) break;
    await new Promise((ready) => setTimeout(ready, 5000));
  }
  await expect(version(fresh)).toContainText(target);
  await fresh.screenshot({
    path: "MVP_Evidence/screens/about-after-update.png",
  });
  console.log("Fresh browser: " + (await version(fresh).textContent()));
  await old.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.update();
  });
  await expect
    .poll(
      async () => {
        await old.reload();
        await showAbout(old);
        return await version(old).textContent();
      },
      { timeout: 40_000 },
    )
    .toContain(target);
  await old.screenshot({ path: "MVP_Evidence/screens/about-warm-updated.png" });
  await writeFile(
    "MVP_Evidence/web-update.log",
    `${initial} → ${await version(old).textContent()}. Both fresh and warm browsers reached the target after refresh.\n`,
  );
} finally {
  await browser.close();
}
