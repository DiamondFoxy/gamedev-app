import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createHash, randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { oauthHealth, oauthRoute } from "./oauth.mjs";

test("relay health identifies callback configuration without returning credentials", async () => {
  const marker = "oauth-test-only-confidential-value";
  const response = oauthHealth({
    RELAY_PUBLIC_URL: "https://relay.example.test",
    GOOGLE_CLIENT_ID: "fixture",
    GOOGLE_CLIENT_SECRET: marker,
    SESSION_SECRET: marker.repeat(2),
    OAUTH_DB: {},
  });
  const text = await response.text();
  assert.equal(response.status, 200);
  assert.equal(text.includes(marker), false);
  const data = JSON.parse(text);
  assert.equal(data.providers.google.configured, true);
  assert.equal(data.providers.github.configured, false);
  assert.equal(
    data.providers.google.callback,
    "https://relay.example.test/auth/google/callback",
  );
});

const random = () => randomBytes(32).toString("base64url");
const hash = (text) => createHash("sha256").update(text).digest("base64url");
function prepare(database, sql) {
  let i = 0;
  const query = sql.replaceAll("?", () => "$" + ++i);
  return {
    bind: (...args) => {
      const run = (db = database) => db.query(query, args);
      return {
        run,
        all: async () => ({ results: (await run()).rows }),
        first: async (column) => {
          const row = (await run()).rows[0];
          return column ? row?.[column] : row;
        },
      };
    },
  };
}

test("Google and GitHub browser callbacks link a verified email and redeem a bound code once", async () => {
  const database = new PGlite();
  try {
    await database.exec(
      (
        await readFile(new URL("./oauth-schema.sql", import.meta.url), "utf8")
      ).replace("expires INTEGER", "expires BIGINT"),
    );
    const origin = "https://relay.example.test";
    const webReturn = "https://example.test/learn/";
    const env = {
      OAUTH_DB: {
        prepare: (sql) => prepare(database, sql),
        batch: (commands) =>
          database.transaction(async (tx) => {
            for (const command of commands) await command.run(tx);
          }),
      },
      SESSION_SECRET: random(),
      RELAY_PUBLIC_URL: origin,
      OAUTH_WEB_RETURN: webReturn,
      GOOGLE_CLIENT_ID: "google-fixture",
      GOOGLE_CLIENT_SECRET: "fixture",
      GITHUB_CLIENT_ID: "github-fixture",
      GITHUB_CLIENT_SECRET: "fixture",
    };
    let expectedVerifier;
    let devicePolls = 0;
    const signed = async (secret, value) => hash(secret + value);
    const call = (path, options) =>
      oauthRoute(new Request(new URL(path, origin), options), env, {
        sign: signed,
        limit: () => true,
        readBody: (request) => request.json(),
        verify: async (request, secret) => {
          const [id, expiry, signature] = request.headers
            .get("authorization")
            .slice(7)
            .split(".");
          return signature === (await signed(secret, id + "." + expiry))
            ? id
            : undefined;
        },
        fetcher: async (url, init) => {
          if (url.endsWith("/device/code"))
            return Response.json({
              device_code: "fixture-device",
              user_code: "MOCK-CODE",
              verification_uri: "https://github.com/login/device",
              expires_in: 60,
              interval: 5,
            });
          if (url.includes("token")) {
            if (init.body.get("device_code") === "fixture-device")
              return Response.json(
                ++devicePolls === 1
                  ? { error: "authorization_pending" }
                  : { access_token: "fixture-only" },
              );
            assert.equal(
              hash(init.body.get("code_verifier")),
              expectedVerifier,
            );
            return Response.json({ access_token: "fixture-only" });
          }
          assert.equal(init.headers.Authorization, "Bearer fixture-only");
          if (url.endsWith("userinfo"))
            return Response.json({
              sub: "google-id",
              email: "learner@example.test",
              email_verified: true,
              name: "Learner",
            });
          if (url.endsWith("emails"))
            return Response.json([
              { email: "learner@example.test", primary: true, verified: true },
            ]);
          return Response.json({ id: 42, login: "learner" });
        },
      });
    const post = (path, body) =>
      call(path, { method: "POST", body: JSON.stringify(body) });
    const login = async (provider) => {
      const state = random(),
        verifier = random();
      const query = new URLSearchParams({
        state,
        challenge: hash(verifier),
        return: webReturn,
      });
      const rejected = new URLSearchParams(query);
      rejected.set("return", "https://wrong.test/");
      assert.equal(
        (await call("/auth/" + provider + "/start?" + rejected)).status,
        400,
      );
      const started = await call("/auth/" + provider + "/start?" + query);
      assert.equal(started.status, 302);
      const authorize = new URL(started.headers.get("location"));
      assert.equal(
        authorize.searchParams.get("redirect_uri"),
        origin + "/auth/" + provider + "/callback",
      );
      expectedVerifier = authorize.searchParams.get("code_challenge");
      const returned = await call(
        "/auth/" +
          provider +
          "/callback?" +
          new URLSearchParams({
            state: authorize.searchParams.get("state"),
            code: "provider-fixture",
          }),
      );
      const callback = new URL(returned.headers.get("location"));
      assert.equal(callback.origin + callback.pathname, webReturn);
      assert.equal(callback.searchParams.get("oauth_state"), state);
      const proof = {
        code: callback.searchParams.get("oauth_code"),
        state,
        verifier,
      };
      assert.equal(
        (await post("/auth/exchange", { ...proof, verifier: random() })).status,
        401,
      );
      const response = await post("/auth/exchange", proof);
      assert.equal(response.status, 200);
      assert.equal((await post("/auth/exchange", proof)).status, 401);
      return response.json();
    };
    const google = await login("google");
    const github = await login("github");
    assert.equal(google.user.id, github.user.id);
    assert.deepEqual(github.user.providers, ["github", "google"]);
    const state = random(),
      verifier = random();
    const start = await post("/auth/github/device-start", {
      state,
      challenge: hash(verifier),
    });
    const device = await start.json();
    assert.equal(device.userCode, "MOCK-CODE");
    assert.equal(
      (
        await post("/auth/github/device-poll", {
          id: device.id,
          state,
          verifier: random(),
        })
      ).status,
      401,
    );
    const clock = async () => {
      const row = (
        await database.query("SELECT value FROM oauth_attempts WHERE id=$1", [
          device.id,
        ])
      ).rows[0];
      const attempt = JSON.parse(row.value);
      await database.query("UPDATE oauth_attempts SET value=$1 WHERE id=$2", [
        JSON.stringify({ ...attempt, next: 0 }),
        device.id,
      ]);
    };
    await clock();
    const waiting = await (
      await post("/auth/github/device-poll", { id: device.id, state, verifier })
    ).json();
    assert.equal(waiting.pending, true);
    await clock();
    const authorized = await (
      await post("/auth/github/device-poll", { id: device.id, state, verifier })
    ).json();
    const deviceSession = await (
      await post("/auth/exchange", { state, verifier, code: authorized.code })
    ).json();
    assert.equal(deviceSession.user.id, github.user.id);
    assert.deepEqual(
      (
        await (
          await call("/auth/session", {
            headers: { Authorization: "Bearer " + github.token },
          })
        ).json()
      ).user,
      github.user,
    );
  } finally {
    await database.close();
  }
});
