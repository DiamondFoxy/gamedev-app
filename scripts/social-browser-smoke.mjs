import { createHash } from "node:crypto";
import { chromium, expect } from "@playwright/test";

const app = new URL(process.argv[2] ?? "http://127.0.0.1:1432/");
const relay = new URL("https://relay.example.test/");
if (app.hostname !== "127.0.0.1")
  throw Error("Run against an isolated local preview.");
const browser = await chromium.launch();
const digest = (value) =>
  createHash("sha256").update(value).digest("base64url");
const user = {
  id: "d3201c27-d120-4810-9fdd-1ba22543eb80",
  email: "learner@example.test",
  name: "Mock OAuth Learner",
  avatar: "",
  providers: [],
};
try {
  const page = await browser.newPage();
  await page.addInitScript(() =>
    localStorage.setItem("gamedev:first-guide:v1", "{}"),
  );
  const attempts = new Map();
  const links = new Set();
  await page.route(relay.href + "**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "Content-Type, Authorization",
      "access-control-allow-methods": "GET, POST, OPTIONS",
    };
    const json = (body, status = 200) =>
      route.fulfill({ status, headers, json: body });
    if (request.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    const provider = /^\/auth\/(google|github)\/start$/.exec(url.pathname)?.[1];
    if (provider) {
      if (url.searchParams.has("check")) return json({ available: true });
      const callback = new URL(url.searchParams.get("return"));
      expect(callback.href).toBe(app.href);
      const state = url.searchParams.get("state");
      attempts.set(state, {
        provider,
        challenge: url.searchParams.get("challenge"),
      });
      callback.searchParams.set("oauth_state", state);
      callback.searchParams.set("oauth_code", digest(state));
      return route.fulfill({
        status: 302,
        headers: { ...headers, location: callback.href },
      });
    }
    if (url.pathname === "/auth/exchange") {
      const { code, state, verifier } = request.postDataJSON();
      const proof = attempts.get(state);
      if (
        !proof ||
        proof.challenge !== digest(verifier) ||
        code !== digest(state)
      )
        return json({ error: "Invalid proof." }, 401);
      attempts.delete(state);
      links.add(proof.provider);
      return json({
        token: "isolated-browser-test-session",
        user: { ...user, providers: [...links] },
      });
    }
    if (
      url.pathname === "/auth/session" &&
      request.headers().authorization === "Bearer isolated-browser-test-session"
    )
      return json({ user: { ...user, providers: [...links] } });
    return json({ error: "Unexpected request." }, 404);
  });
  for (const provider of ["Google", "GitHub"]) {
    await page.goto(app.href + "#/signin?returnTo=%2Fsettings%3Ftab%3DAccount");
    await page
      .getByRole("button", { name: "Continue with " + provider })
      .click();
    const profile = page.locator(".profile-card");
    await expect(profile).toContainText("Mock OAuth Learner");
    await expect(profile).toContainText("learner@example.test");
    await page.reload();
    await expect(profile).toContainText("Mock OAuth Learner");
    await expect(profile).toContainText("learner@example.test");
    await page
      .locator("main")
      .getByRole("button", { name: "Sign out", exact: true })
      .click();
    await expect(profile).toHaveCount(0);
  }
  expect([...links]).toEqual(["google", "github"]);
  console.log(
    "Google and GitHub mock Web redirects, PKCE exchange, linked identity, persistent session, and sign-out passed.",
  );
} finally {
  await browser.close();
}
