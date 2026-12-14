import { cp, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { unzipSync } from "fflate";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { chromium, devices, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const args = process.argv.slice(2);
const base = new URL(
  args.find((arg) => !arg.startsWith("--")) ??
    "https://diamondfoxy.github.io/gamedev-content/",
);
const output = resolve("MVP_Evidence");
const screens = join(output, "screens");
await mkdir(screens, { recursive: true });
const browser = await chromium.launch();
const faults = [];
const contrast = [];
const capture = async (page, name) =>
  page.screenshot({
    path: join(screens, name + ".png"),
    animations: "disabled",
  });
const open = (page, route) => page.goto(new URL("#" + route, base).href);
try {
  if (
    !args.includes("--resume") ||
    !(await stat(join(output, "MVP-demo-captioned.webm")).catch(() => null))
  ) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      recordVideo: { dir: output, size: { width: 1440, height: 1000 } },
    });
    const page = await context.newPage();
    const recordingStart = performance.now();
    const timestamps = {};
    await page.addInitScript(() =>
      localStorage.setItem("gamedev:first-guide:v1", "{}"),
    );
    page.on("pageerror", (error) =>
      faults.push({ route: page.url(), error: error.message }),
    );
    await page.addInitScript(() => {
      window.addEventListener("DOMContentLoaded", () => {
        const note = document.createElement("div");
        note.id = "mvp-evidence-caption";
        note.style.cssText =
          "position:fixed;bottom:24px;left:20%;right:20%;padding:14px;text-align:center;font:600 20px system-ui;background:#111;color:#fff;z-index:99999;pointer-events:none;border-radius:8px";
        note.hidden = true;
        document.body.append(note);
      });
    });
    const captionScene = async (caption) => {
      await page.evaluate((value) => {
        const note = document.getElementById("mvp-evidence-caption");
        note.textContent = value;
        note.hidden = false;
      }, caption);
    };
    const show = async (name, caption, duration = 15_000) => {
      await captionScene(caption);
      await capture(page, name);
      timestamps[name] = (performance.now() - recordingStart) / 1000 + 1;
      await page.waitForTimeout(duration);
      await page.locator("#mvp-evidence-caption").evaluate((note) => {
        note.hidden = true;
      });
    };
    await open(page, "/");
    await expect(
      page.getByRole("link", { name: "Create a game", exact: true }),
    ).toBeVisible();
    await show(
      "home",
      "Build your first game without writing code. Try the jump-height control on Home.",
    );
    await page
      .getByRole("link", { name: "Create a game", exact: true })
      .click();
    await page.getByRole("button", { name: "Platformer", exact: true }).click();
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await show(
      "editor-running",
      "The Platformer template runs right away. Use the arrow keys to move.",
    );
    await page
      .locator(".studio-node-help")
      .filter({ hasText: /^Jump/ })
      .click();
    await page.getByLabel("Jump height").fill("440");
    await show(
      "node-graph",
      "Select Jump and raise the jump height. The inspector changes how the scene runs.",
    );
    await page
      .locator(".studio-asset-list button")
      .filter({ hasText: /Add coin$/ })
      .click();
    await page.locator('[data-guide-target="score"]').first().click();
    await page
      .getByRole("button", { name: "Remove selected node", exact: true })
      .click();
    await page.getByLabel("Node", { exact: true }).selectOption("Add Score");
    await page.getByRole("button", { name: "Add node", exact: true }).click();
    await page
      .getByLabel("From node")
      .selectOption({ label: "On Collision (output 4)" });
    await page
      .getByLabel("To node")
      .selectOption({ label: "Add Score (input 4)" });
    await page.getByRole("button", { name: "Connect nodes" }).click();
    await show(
      "assets",
      "Add a coin and connect On Collision to Add Score. The asset library lists royalty-free items.",
    );
    await page.getByRole("button", { name: "Stop", exact: true }).click();
    await page.getByRole("button", { name: "Play", exact: true }).click();
    const scene = page.getByLabel("Game scene", { exact: true });
    await scene.scrollIntoViewIfNeeded();
    await scene.focus();
    await expect(scene).toHaveAttribute("data-score", "0");
    await captionScene(
      "The raised jump clears more space. Use the arrows to reach a coin and watch the score.",
    );
    await page.keyboard.down("Space");
    await expect
      .poll(async () => Number(await scene.getAttribute("data-player-y")))
      .toBeLessThan(95);
    await capture(page, "raised-jump");
    await page.keyboard.up("Space");
    await expect(scene).toHaveAttribute("data-player-y", "186.0");
    await page.keyboard.down("ArrowRight");
    try {
      await expect(scene).toHaveAttribute("data-score", /^[1-9]\d*$/);
    } finally {
      await page.keyboard.up("ArrowRight");
    }
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(1_500);
    await page.keyboard.up("ArrowRight");
    await page.keyboard.down("ArrowLeft");
    await page.waitForTimeout(2_000);
    await page.keyboard.up("ArrowLeft");
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(1_500);
    await page.keyboard.up("ArrowRight");
    await show(
      "gameplay-scored",
      "Touching the coin runs Add Score. The score is now above zero.",
      7_000,
    );
    await page
      .getByRole("button", { name: "Why doesn't my game work?" })
      .click();
    await show(
      "companion",
      "The offline companion checks the graph for common wiring and scene problems.",
    );
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Export to Web", exact: true })
      .click();
    const exported = await download;
    expect(exported.suggestedFilename()).toBe("game-web.zip");
    const sample = join(output, "sample-export");
    await mkdir(sample, { recursive: true });
    const zip = join(sample, "game-web.zip");
    await exported.saveAs(zip);
    const index = unzipSync(await readFile(zip))["index.html"];
    if (!index) throw Error("Export ZIP does not contain index.html.");
    await writeFile(join(sample, "index.html"), index);
    await show(
      "export",
      "Export to Web downloads a ZIP. Extract it and open index.html in a browser.",
      8_000,
    );
    await page.goto(pathToFileURL(join(sample, "index.html")).href);
    const exportedScene = page.getByLabel("Game scene");
    await exportedScene.focus();
    await page.keyboard.down("ArrowRight");
    try {
      await expect(exportedScene).toHaveAttribute("data-score", /^[1-9]\d*$/);
    } finally {
      await page.keyboard.up("ArrowRight");
    }
    await show(
      "exported-game-running",
      "The exported game runs on its own in the browser.",
      9_000,
    );
    await open(page, "/pro");
    await expect(
      page.getByRole("heading", { name: /7\.500 BHD/ }),
    ).toBeVisible();
    await show(
      "pricing",
      "Creator Tier costs 7.500 BHD per month. Free includes two projects and Web export.",
    );
    const video = page.video();
    await context.close();
    await video.saveAs(join(output, "MVP-demo-captioned.webm"));
    await video.delete();
    const webm = join(output, "MVP-demo-captioned.webm");
    const ffmpeg = process.env.FFMPEG ?? "ffmpeg";
    execFileSync(
      ffmpeg,
      [
        "-y",
        "-i",
        webm,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        join(output, "MVP-demo-captioned.mp4"),
      ],
      { stdio: "inherit" },
    );
    for (const moment of [
      "gameplay-scored",
      "exported-game-running",
      "pricing",
    ]) {
      execFileSync(
        ffmpeg,
        [
          "-loglevel",
          "error",
          "-y",
          "-ss",
          String(timestamps[moment]),
          "-i",
          webm,
          "-frames:v",
          "1",
          join(screens, "video-" + moment + ".png"),
        ],
        { stdio: "inherit" },
      );
    }
    await writeFile(
      join(output, "video-moments.json"),
      JSON.stringify(timestamps, null, 2),
    );
  }

  const review = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const audit = await review.newPage();
  await audit.addInitScript(() =>
    localStorage.setItem("gamedev:first-guide:v1", "{}"),
  );
  audit.on("pageerror", (error) =>
    faults.push({ route: audit.url(), error: error.message }),
  );
  for (const [route, name, heading] of [
    ["/create/tutorials", "tutorials", "Visual scripting tutorials"],
    ["/glossary", "glossary", "Game Dev Glossary"],
    ["/create/store", "store-demo", "Community store"],
    ["/admin/user-testing", "admin-access-guard", "User testing"],
    ["/signin", "sign-in", "Sign in"],
  ]) {
    await open(audit, route);
    await expect(
      audit.getByRole("heading", { name: heading, exact: true }).first(),
    ).toBeVisible();
    await capture(audit, name);
    const result = await new AxeBuilder({ page: audit })
      .withRules(["color-contrast"])
      .analyze();
    contrast.push({
      route,
      violations: result.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      })),
    });
  }
  await audit.goto(new URL("?test=1#/", base).href);
  await expect(
    audit.getByRole("heading", { name: "MVP user testing" }),
  ).toBeVisible();
  await capture(audit, "user-testing");
  await audit.getByLabel("I consent to take part.").check();
  await audit.getByLabel("Tester code").fill("DEMO");
  await audit.getByLabel("Demo mode (excluded from reports)").check();
  await audit.getByRole("button", { name: "Start testing" }).click();
  await expect(
    audit.getByText("What to do:", { exact: true }).first(),
  ).toBeVisible();
  await capture(audit, "test-task-instructions");
  await audit.goto(base.href);
  await audit.getByRole("button", { name: "Node", exact: true }).hover();
  await expect(
    audit.getByRole("tooltip").filter({ visible: true }).first(),
  ).toBeVisible();
  await capture(audit, "node-tooltip");
  const phone = await browser.newPage({ ...devices["Pixel 7"] });
  await phone.addInitScript(() =>
    localStorage.setItem("gamedev:first-guide:v1", "{}"),
  );
  await open(phone, "/create");
  await expect(
    phone.getByRole("heading", { name: "Create", exact: true }),
  ).toBeVisible();
  await capture(phone, "phone");
} finally {
  await browser.close();
}
await writeFile(
  join(output, "browser-audit.json"),
  JSON.stringify({ faults, contrast, testedRole: "guest" }, null, 2),
);
await writeFile(
  join(output, "LINK.txt"),
  "Published MVP: https://diamondfoxy.github.io/gamedev-content/\n" +
    "Published testing mode: https://diamondfoxy.github.io/gamedev-content/?test=1\n" +
    "Evidence captured from: " +
    base.href +
    "\n",
);
for (const file of ["MVP_README.md", "MVP_AUDIT.md"])
  await cp(file, join(output, file));
await mkdir(join(output, "testing"), { recursive: true });
for (const file of [
  "TESTER_SCRIPT.md",
  "Questionnaire.docx",
  "Questionnaire.pdf",
  "Observation_Sheet.docx",
]) {
  if (await stat(join("testing", file)).catch(() => null))
    await cp(join("testing", file), join(output, "testing", file));
}
