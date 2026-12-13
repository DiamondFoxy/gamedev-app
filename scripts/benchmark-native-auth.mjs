import { chromium } from "@playwright/test";

const [port, launchedAt, version, email, password] = process.argv.slice(2);
let browser;
try {
  for (let attempt = 0; attempt < 50 && !browser; attempt++) {
    try {
      browser = await chromium.connectOverCDP("http://127.0.0.1:" + port, {
        timeout: 400,
      });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  }
  let page;
  for (let attempt = 0; attempt < 50 && browser && !page; attempt++) {
    page = browser
      .contexts()
      .flatMap((context) => context.pages())
      .find((tab) => tab.url().includes("tauri.localhost"));
    if (!page) await new Promise((resolve) => setTimeout(resolve, 80));
  }
  if (!page) throw Error("The benchmark app did not start.");
  await page.locator("header.titlebar").waitFor({ state: "attached" });
  const shell = await page.evaluate(
    (launch) => Math.round(performance.timeOrigin + performance.now() - launch),
    Number(launchedAt),
  );
  const signin = await page.evaluate(
    async ({ email, password }) => {
      const invoke = window.__TAURI_INTERNALS__.invoke;
      const data = await invoke("local_support", {
        action: "diagnostics",
        data: {},
      });
      if (!String(data.path).includes("com.gamedev.learning.session-smoke"))
        throw Error("Use an isolated benchmark app.");
      await invoke("local_account", { action: "signout", data: {} });
      const start = performance.now();
      await invoke("local_account", {
        action: "signin",
        data: { email, password, remember: false },
      });
      return Math.round(performance.now() - start);
    },
    { email, password },
  );
  console.log(
    JSON.stringify({ version, startup_ms: shell, signin_backend_ms: signin }),
  );
} finally {
  await browser?.close();
}
