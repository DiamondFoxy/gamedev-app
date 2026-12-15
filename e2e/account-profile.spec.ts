import { expect, test, type Page } from "@playwright/test";

/**
 * Settings → Account with a stand-in for the desktop account service, so the
 * page runs as in the installed app: the profile card comes first and photo,
 * username and password changes reach the account service.
 */
async function installDesktopAccount(page: Page) {
  await page.addInitScript(() => {
    const calls: { action: string; data: Record<string, unknown> }[] = [];
    let user = {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Profile Tester",
      email: "profile-tester",
      role: "free",
      avatar: "",
      username: "profile_tester",
      must_change: false,
      admin_mode: false,
    };
    const callbacks = new Map<number, (value: unknown) => void>();
    let next = 1;
    Object.assign(window, {
      isTauri: true,
      __accountCalls: calls,
      __TAURI_INTERNALS__: {
        metadata: {
          currentWindow: { label: "main" },
          currentWebview: { windowLabel: "main", label: "main" },
        },
        transformCallback(callback: (value: unknown) => void) {
          const id = next++;
          callbacks.set(id, callback);
          return id;
        },
        unregisterCallback(id: number) {
          callbacks.delete(id);
        },
        convertFileSrc: (path: string) => path,
        async invoke(command: string, args: Record<string, unknown> = {}) {
          if (command === "local_profile_snapshot") return {};
          if (command !== "local_account") return null;
          const action = String(args.action);
          const data = (args.data ?? {}) as Record<string, unknown>;
          calls.push({ action, data });
          if (action === "bootstrap") return { user, needsAdmin: false };
          if (action === "session") return user;
          if (action === "accounts") return [user];
          if (action === "linkedAccounts") return { providers: ["github"] };
          if (action === "usernameAvailable") return true;
          if (action === "change") return { recoveryCode: "TEST-CODE-1234" };
          if (action === "update") {
            user = {
              ...user,
              name: String(data.name),
              avatar: String(data.avatar),
              username: (data.username as string) ?? user.username,
            };
            return user;
          }
          return null;
        },
      },
    });
  });
}
const calls = (page: Page, action: string) =>
  page.evaluate(
    (name) =>
      (
        window as unknown as {
          __accountCalls: { action: string; data: Record<string, unknown> }[];
        }
      ).__accountCalls.filter((call) => call.action === name),
    action,
  );

test.beforeEach(async ({ page }) => {
  await installDesktopAccount(page);
  await page.goto("/#/settings?tab=Account");
  const skip = page.getByRole("button", { name: "Skip guide" });
  if (await skip.isVisible().catch(() => false)) await skip.click();
});

test("the profile card is the first section of Settings → Account", async ({
  page,
}) => {
  const headings = page.locator(".account-settings h2");
  await expect(headings.first()).toHaveText("Profile");
  await expect(headings).toHaveText([
    "Profile",
    "Linked accounts",
    "Change password",
    "Sign out and delete",
  ]);
  await expect(page.getByText("@profile_tester")).toBeVisible();
  await expect(page.getByLabel("Roles").getByText("User")).toBeVisible();
  await expect(page.getByText(/Level \d+ · \d+ gems/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Edit profile" }),
  ).toBeVisible();
  await expect(page.getByText("Linked", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign out of all devices" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Delete account" }),
  ).toBeVisible();
});

test("a new photo is cropped to 400×400 and saved", async ({ page }) => {
  const png = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(800, 600);
    const drawing = canvas.getContext("2d")!;
    drawing.fillStyle = "#00cec9";
    drawing.fillRect(0, 0, 800, 600);
    const blob = await canvas.convertToBlob({ type: "image/png" });
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await page.getByLabel("Change photo").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: Buffer.from(png),
  });
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  const [update] = await calls(page, "update");
  const size = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, String(update.data.avatar));
  expect(size).toEqual([400, 400]);
  await expect(page.getByRole("img", { name: "Profile photo" })).toBeVisible();
});

test("the username and password can be changed", async ({ page }) => {
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.getByLabel("Username").fill("new_handle");
  await expect(page.getByText("Username available.")).toBeVisible();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("@new_handle")).toBeVisible();
  expect((await calls(page, "update"))[0].data.username).toBe("new_handle");

  await page.getByLabel("Current password").first().fill("old-password-123");
  await page
    .getByLabel("New password", { exact: true })
    .fill("Brand-new-pass-456");
  await page.getByLabel("Confirm password").fill("Brand-new-pass-456");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("TEST-CODE-1234")).toBeVisible();
  expect((await calls(page, "change"))[0].data).toEqual({
    current: "old-password-123",
    password: "Brand-new-pass-456",
  });
});

test("profile pictures, backgrounds and a custom frame", async ({ page }) => {
  await page.getByRole("button", { name: "Edit profile" }).click();
  await expect(page.getByRole("button", { name: "Take photo" })).toBeVisible();
  await page.getByRole("radio", { name: "Ocean background" }).click();
  await page.getByRole("button", { name: "Picture 🐉" }).click();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  const [update] = await calls(page, "update");
  expect(String(update.data.avatar)).toMatch(/^data:image\/png/);

  const frames = page.getByRole("radiogroup", { name: "Profile frame" });
  await frames.getByRole("radio", { name: "Custom frame" }).click();
  await page.getByRole("radio", { name: "Frame colour #ff7675" }).click();
  await page.locator(".frame-editor select").selectOption({ label: "dashed" });
  await expect(page.locator("html")).toHaveAttribute("data-frame", "custom");
  const vars = await page.evaluate(() => {
    const style = document.documentElement.style;
    return [
      style.getPropertyValue("--frame-color"),
      style.getPropertyValue("--frame-style"),
    ];
  });
  expect(vars).toEqual(["#ff7675", "dashed"]);
  await expect(page.getByLabel("Any frame colour")).toBeDisabled();
});
