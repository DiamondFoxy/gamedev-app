import { expect, test } from "@playwright/test";
test("guest completes step checks and passes the final quiz", async ({
  page,
}) => {
  await page.goto("/#/lesson/unity-2d-starter-path-1");
  await expect(
    page.getByRole("heading", { name: "Setting Up Your First 2D Scene" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /2\. Review your result/ }),
  ).toBeDisabled();
  await page
    .getByRole("radio", { name: "Add a separate mechanic first" })
    .check();
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.getByText(/Incorrect\./)).toBeVisible();
  await page.getByRole("radio", { name: /Create a 2D scene/ }).check();
  await page.getByRole("button", { name: "Retry answer", exact: true }).click();
  await page.getByRole("link", { name: "Next task" }).click();
  await expect(
    page.getByRole("heading", { name: "Review your result", exact: true }),
  ).toBeVisible();
  await page.getByRole("radio", { name: "True", exact: true }).first().check();
  await page
    .getByRole("button", { name: "Check answer", exact: true })
    .first()
    .click();
  await page
    .getByRole("radio", { name: "Compare what happens with an expectation" })
    .check();
  await page
    .getByRole("group", { name: /How can you verify/ })
    .locator("..")
    .getByRole("button", { name: "Check answer" })
    .click();
  await page
    .getByRole("button", {
      name: "Move Compare the result with the prediction down",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Move Compare the result with the prediction down",
    })
    .click();
  await page
    .getByRole("group", { name: /Put the testing steps/ })
    .locator("..")
    .getByRole("button", { name: "Check answer" })
    .click();
  await page
    .getByRole("group", { name: /If your result differs/ })
    .getByRole("radio", { name: "True", exact: true })
    .check();
  await page
    .getByRole("group", { name: /If your result differs/ })
    .locator("..")
    .getByRole("button", { name: "Check answer" })
    .click();
  await expect(
    page.getByText("Lesson completed", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Review mistakes" }).click();
  await expect(
    page.getByText("Passed on retry", { exact: false }),
  ).toBeVisible();
});
test("Code Lab runs checks, saves a script, and renders the live canvas", async ({
  page,
}) => {
  await page.goto("/#/code-lab?track=web");
  await expect(
    page.getByRole("heading", { name: "Live game canvas" }),
  ).toBeVisible();
  const model = page.getByRole("textbox", { name: "Code editor" });
  await expect(model).toBeVisible();
  await model.press("Control+a");
  await page.keyboard.insertText("game.player.speed = 160;");
  await page.getByRole("button", { name: "Run checks", exact: true }).click();
  await expect(
    page.getByRole("list", { name: "Code check results" }),
  ).toContainText("Pass");
  await expect(
    page.getByRole("heading", { name: "Exercise knowledge check" }),
  ).toBeVisible();
  const preview = page.frameLocator('iframe[title="Live game canvas"]');
  await expect(preview.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Save to My Code" }).click();
  await page.getByRole("link", { name: "My Code" }).click();
  await expect(
    page.getByText("game.player.speed = 160;", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await page.getByLabel("Snippet name").fill("Platformer test");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(
    page.getByRole("heading", { name: "Platformer test" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Platformer test" }),
  ).toBeVisible();
});
test("keyboard and pointer can open the learning paths flyout", async ({
  page,
}, info) => {
  test.skip(
    info.project.name === "phone",
    "Desktop pointer and keyboard check.",
  );
  await page.goto("/#/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const link = nav.getByRole("link", { name: "Tutorials", exact: true });
  await link.hover();
  const popup = page.getByLabel("Tutorials shortcuts", { exact: true });
  await expect(
    popup.getByRole("link", { name: "Unity 2D Starter Path" }),
  ).toBeVisible();
  await page.mouse.move(600, 80);
  await expect(popup).toBeHidden();
  await link.focus();
  await expect(popup).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(
    popup.getByRole("link", { name: "Unity 2D Starter Path" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
});

test("long-press opens path shortcuts on a phone", async ({
  page,
  context,
}, info) => {
  test.skip(info.project.name !== "phone", "Phone touch check.");
  await page.goto("/#/");
  const tab = page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Tutorials" });
  await expect(tab).toBeVisible();
  const rect = await tab.boundingBox();
  if (!rect) throw new Error("Could not locate the Paths tab");
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }],
  });
  const menu = page.getByLabel("Tutorials shortcuts", { exact: true });
  await expect(
    menu.getByRole("link", { name: "Godot 4 Fundamentals" }),
  ).toBeVisible();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(
    page.getByRole("heading", { name: "Welcome to Game Dev Learning" }),
  ).toBeVisible();
});
