import { expect, test, type Page } from "@playwright/test";

/**
 * Every picture slot is filled for every kind of user: a guest, a free
 * learner, Creator Tier and an admin see the same chapter, lesson, glossary,
 * course and reward pictures, and no empty "name · size" box anywhere.
 */
type Role = "guest" | "free" | "pro" | "admin";

/** Signs in through a stand-in for the desktop account service. */
async function signInAs(page: Page, role: Exclude<Role, "guest">) {
  await page.addInitScript((role) => {
    const user = {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Picture Tester",
      email: "picture-tester",
      role,
      avatar: "",
      username: "picture_tester",
      must_change: false,
      admin_mode: role === "admin",
    };
    const callbacks = new Map<number, (value: unknown) => void>();
    let next = 1;
    Object.assign(window, {
      isTauri: true,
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
          if (action === "bootstrap") return { user, needsAdmin: false };
          if (action === "session") return user;
          if (action === "accounts") return [user];
          if (action === "linkedAccounts") return { providers: [] };
          return null;
        },
      },
    });
  }, role);
}

async function open(page: Page, hash: string) {
  await page.goto("/#" + hash);
  const skip = page.getByRole("button", { name: "Skip guide" });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await expect(page.locator("main h1, main h2").first()).toBeVisible();
}

/** Loads every lazy picture on the page, then checks none is empty or broken. */
async function expectAllPictures(page: Page, where: string, minimum: number) {
  const result = await page.evaluate(async () => {
    for (const image of document.images) image.loading = "eager";
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((done) => setTimeout(done, 300));
    const pictures = [
      ...document.querySelectorAll<HTMLImageElement>("main img"),
    ];
    await Promise.all(
      pictures.map((image) =>
        image.complete
          ? null
          : new Promise((done) => {
              image.onload = image.onerror = done;
            }),
      ),
    );
    window.scrollTo(0, 0);
    return {
      shown: pictures.filter((image) => image.src.includes("/learning/"))
        .length,
      broken: pictures
        .filter((image) => !image.naturalWidth)
        .map((image) => image.src),
      empty: [...document.querySelectorAll("main div.slot")].map(
        (slot) => slot.textContent,
      ),
    };
  });
  expect(result.empty, where + ": empty picture boxes").toEqual([]);
  expect(result.broken, where + ": pictures that failed to load").toEqual([]);
  expect(result.shown, where + ": pictures shown").toBeGreaterThanOrEqual(
    minimum,
  );
}

for (const role of ["guest", "free", "pro", "admin"] as const) {
  test(`${role}: chapters, lessons, glossary, courses and rewards show every picture`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    if (role !== "guest") await signInAs(page, role);

    await open(page, "/chapters");
    await expect(page.getByText("Chapter 1", { exact: true })).toBeVisible();
    await expectAllPictures(page, role + " chapters", 2);

    for (const section of ["/chapters/2d/4", "/chapters/3d/7"]) {
      await open(page, section);
      const engines = page
        .locator(".task-engine-menu")
        .getByRole("group", { name: "Engine" });
      for (const engine of [
        "Our Visual Editor",
        "Unity 6 LTS",
        "Unreal 5.4+",
        "Godot 4.3+",
      ]) {
        await engines
          .getByRole("button", {
            name: new RegExp(engine.replace(/[.+]/g, "\\$&")),
          })
          .click();
        await expectAllPictures(page, `${role} ${section} ${engine}`, 2);
      }
    }

    await open(page, "/lesson/unity-2d-starter-path-1?step=1");
    await expectAllPictures(page, role + " tutorial", 2);

    await open(page, "/glossary");
    await expectAllPictures(page, role + " glossary", 49);

    await open(page, "/paths");
    await expectAllPictures(page, role + " tutorials", 4);

    await open(page, "/rewards");
    await expectAllPictures(page, role + " rewards", 9);
  });
}
