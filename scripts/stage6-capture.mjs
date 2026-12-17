// Records the Stage 6 MVP demonstration video and screenshots from the
// public GameSprout site. Captions are drawn over the page for the video.
// Run: node scripts/stage6-capture.mjs [base url] [output folder]
import { mkdir, rename, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium, devices } from "@playwright/test";

const base = process.argv[2] ?? "https://diamondfoxy.github.io/gamedev-content/";
const out = resolve(process.argv[3] ?? "Stage6_Submission/MVP_Evidence");
const shots = join(out, "screenshots");
await mkdir(shots, { recursive: true });
const url = (route) => new URL("#" + route, base).href;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: out, size: { width: 1440, height: 900 } },
});
await context.addInitScript(() =>
  localStorage.setItem("gamedev:first-guide:v1", "{}"),
);
const page = await context.newPage();
let n = 0;
const shot = async (name) => {
  n += 1;
  await page.mouse.move(1435, 895);
  await pause(400);
  await page.screenshot({ path: join(shots, String(n).padStart(2, "0") + "-" + name + ".png") });
};
const caption = async (text) => {
  await page.evaluate((text) => {
    let box = document.getElementById("stage6-caption");
    if (!box) {
      box = document.createElement("div");
      box.id = "stage6-caption";
      Object.assign(box.style, {
        position: "fixed", left: "50%", bottom: "18px", transform: "translateX(-50%)",
        zIndex: 99999, padding: "10px 18px", borderRadius: "10px", maxWidth: "80%",
        background: "rgba(11,19,0,0.88)", color: "#B8F15A", font: "600 20px Inter, Segoe UI, sans-serif",
        boxShadow: "0 4px 18px rgba(0,0,0,0.5)", pointerEvents: "none", textAlign: "center",
      });
      document.body.appendChild(box);
    }
    box.textContent = text;
  }, text);
};
const clearCaption = () =>
  page.evaluate(() => document.getElementById("stage6-caption")?.remove());
const step = async (text, action, name, wait = 1800) => {
  await action();
  await page.waitForTimeout(600);
  if (name) await shot(name);
  await caption(text);
  await page.waitForTimeout(wait);
  await clearCaption();
};
const skipGuide = async () => {
  const skip = page.getByRole("button", { name: "Skip guide" });
  if (await skip.isVisible().catch(() => false)) await skip.click();
};

try {
  // 1. Home and the promise.
  await page.goto(url("/"));
  await page.waitForTimeout(2500);
  await skipGuide();
  await step("GameSprout: learn to make games step by step, in our editor, Unity, Unreal or Godot", async () => {}, "home", 3000);

  // 2. Create a game without code.
  await step("1 · Create a game from a template, no code needed", async () => {
    await page.goto(url("/create"));
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: "Platformer", exact: true }).click();
  }, "create-platformer", 2500);
  await step("2 · Press Play: the game runs instantly", async () => {
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(700);
    await page.keyboard.up("ArrowRight");
  }, "play", 2500);
  await page.getByRole("button", { name: "Stop", exact: true }).click().catch(() => {});
  await step("3 · Change how the game works with nodes: raise the jump height", async () => {
    await page.getByLabel("Jump height").fill("440").catch(() => {});
  }, "node-graph-jump", 2500);
  await step("4 · Ask the built-in assistant why the game doesn't work", async () => {
    await page.getByRole("button", { name: "Why doesn't my game work?" }).first().click().catch(() => {});
  }, "assistant", 2500);
  await step("5 · Export the game to the Web and share it", async () => {
    await page.getByRole("button", { name: "Export to Web", exact: true }).click().catch(() => {});
  }, "export-web", 2500);

  // 3. Learning: chapters, real engine screenshots, glossary.
  await step("6 · Chapters: build a whole game, one section at a time", async () => {
    await page.goto(url("/chapters"));
    await page.waitForTimeout(1500);
  }, "chapters", 2500);
  await step("7 · Each section: pick your engine on the left", async () => {
    await page.goto(url("/chapters/2d/4"));
    await page.waitForTimeout(1500);
    await page.locator(".task-engine-menu").getByRole("button", { name: /Unity 6/ }).click();
  }, "chapter-section-engine", 2500);
  await step("8 · Real Unity and Unreal screenshots show exactly where to click", async () => {
    await page.locator(".task-shot-frame").first().scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector(".task-shot-frame")?.scrollIntoView({ block: "center" }));
  }, "where-to-find-it-unity", 3000);
  await step("9 · Step by step, each step with its real editor picture", async () => {
    await page.locator(".task-engine-menu").getByRole("button", { name: /Unreal/ }).click();
    await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelector(".task-steps li")?.scrollIntoView({ block: "start" }));
  }, "steps-unreal", 3000);
  await step("10 · Check what you learned with questions, and earn XP and gems", async () => {
    await page.evaluate(() => document.querySelector("[id$='-questions']")?.scrollIntoView({ block: "start" }));
  }, "questions", 2500);
  await step("11 · Glossary: every term with a real engine picture", async () => {
    await page.goto(url("/glossary"));
    await page.waitForTimeout(2000);
  }, "glossary", 2500);
  await step("12 · Tutorials: 24 courses for Unity, Unreal, Godot, design and art", async () => {
    await page.goto(url("/paths"));
    await page.waitForTimeout(2000);
  }, "tutorials", 2500);
  await step("13 · Rewards keep learners coming back", async () => {
    await page.goto(url("/rewards"));
    await page.waitForTimeout(1800);
  }, "rewards", 2200);
  await step("14 · Free to start. Creator Tier: 7.500 BHD a month", async () => {
    await page.goto(url("/pro"));
    await page.waitForTimeout(1800);
  }, "pricing", 3000);
  await step("15 · Built-in user testing: consent, timed tasks and a questionnaire", async () => {
    await page.goto(new URL("?test=1", base).href);
    await page.waitForTimeout(2500);
  }, "user-testing-consent", 3000);
} finally {
  const video = page.video();
  await context.close();
  if (video) await rename(await video.path(), join(out, "GameSprout-MVP-demo.webm"));
}

// Phone screenshots: the same MVP on a mobile screen.
const phone = await browser.newContext({ ...devices["Pixel 7"] });
await phone.addInitScript(() => localStorage.setItem("gamedev:first-guide:v1", "{}"));
const mobile = await phone.newPage();
for (const [route, name] of [["/", "phone-home"], ["/chapters/2d/4", "phone-chapter"], ["/create", "phone-create"]]) {
  await mobile.goto(url(route));
  await mobile.waitForTimeout(2500);
  await mobile.screenshot({ path: join(shots, name + ".png") });
}
await phone.close();
await browser.close();
console.log((await readdir(shots)).length, "screenshots and the demo video in", out);
