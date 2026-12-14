import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { chromium, expect } from "@playwright/test";

const exe = process.env.GDL_UPDATE_EXE;
if (process.platform !== "win32" || !process.env.CI || !exe) {
  throw Error("Run this smoke test in the isolated Windows CI job.");
}
const env = {
  ...process.env,
  WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: "--remote-debugging-port=19333",
  WEBVIEW2_USER_DATA_FOLDER: join(
    process.env.RUNNER_TEMP ?? dirname(exe),
    "gdl-update-webview",
  ),
};
const endpoint = "http://127.0.0.1:19333";
const output = "update-proof";
const results = [];
await mkdir(output, { recursive: true });
const launch = () => {
  const child = spawn(exe, [], {
    env,
    cwd: dirname(exe),
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.on("error", (error) =>
    results.push("Windows launch error: " + error.message),
  );
  child.on("exit", (code) => results.push("Windows exit: " + code));
  for (const pipe of [child.stdout, child.stderr])
    pipe?.on("data", (chunk) => results.push(String(chunk).slice(0, 2000)));
  return child;
};
async function readApp(timeout = 40_000) {
  const stopAt = Date.now() + timeout;
  while (Date.now() < stopAt) {
    const response = await fetch(endpoint + "/json/list", {
      signal: AbortSignal.timeout(1500),
    }).catch(() => undefined);
    if (response?.ok) {
      const contents = await response.json();
      results.push(
        "WebView targets: " + contents.map(({ url }) => url).join(", "),
      );
      if (contents.some(({ url }) => url.includes("tauri.localhost"))) {
        const browser = await chromium.connectOverCDP(endpoint);
        const page = browser
          .contexts()
          .flatMap((context) => context.pages())
          .find((candidate) => candidate.url().includes("tauri.localhost"));
        if (page) return { browser, page };
        await browser.close();
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw Error("The installed app did not expose its isolated WebView.");
}
async function about(page, version, picture) {
  const skip = page.getByRole("button", { name: "Skip guide" });
  if (await skip.isVisible()) await skip.click();
  await page.evaluate(() => {
    location.hash = "/settings?tab=About";
  });
  await expect(
    page.getByText("Version " + version + " · desktop"),
  ).toBeVisible();
  await page.screenshot({ path: output + "/" + picture });
}

let before, after;
try {
  const app = launch();
  before = await readApp();
  await about(before.page, "0.9.1", "01-before.png");
  results.push("Installed v0.9.1 launched.");
  await expect(before.page.getByText(/Update available.*0\.9\.2/)).toBeVisible({
    timeout: 35000,
  });
  await before.page.screenshot({ path: output + "/02-update-available.png" });
  results.push("v0.9.1 detected v0.9.2 through the public feed.");
  const closed = new Promise((resolve) => app.once("exit", resolve));
  await before.page
    .getByRole("button", { name: "Install", exact: true })
    .click()
    .catch(async (error) => {
      if (!before.page.isClosed()) throw error;
    });
  await Promise.race([
    closed,
    new Promise((_, reject) =>
      setTimeout(
        () => reject(Error("Updater did not exit v0.9.1.")),
        180000,
      ).unref(),
    ),
  ]);
  results.push("Tauri handed the signed update to the Windows installer.");
  await new Promise((resolve) => setTimeout(resolve, 10000));
  const restarted = await readApp(20_000).catch(() => undefined);
  if (restarted) {
    after = restarted;
    results.push("The updated app reopened automatically.");
  } else {
    launch();
    after = await readApp();
    results.push(
      "The updater installed the change. The runner relaunched the app.",
    );
  }
  await about(after.page, "0.9.2", "03-after.png");
  results.push("Installed app reports v0.9.2.");
} finally {
  await writeFile(output + "/result.txt", results.join("\n") + "\n");
  await before?.browser.close().catch(() => undefined);
  await after?.browser.close().catch(() => undefined);
}
