import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import test from "node:test";
import worker from "./worker.mjs";

test("mock Google and GitHub exchanges enforce state, PKCE, replay protection and session signatures", async () => {
  const call = async (path, body, token) => {
    const response = await worker.fetch(
      new Request("http://localhost" + path, {
        method: body ? "POST" : "GET",
        ...(body ? { body: JSON.stringify(body) } : {}),
        headers: token ? { authorization: "Bearer " + token } : {},
      }),
      { RELAY_MODE: "mock" },
    );
    return [response.status, await response.json()];
  };
  for (const provider of ["google", "github"]) {
    const path = "/auth/oauth/" + provider;
    const verifier = randomBytes(32).toString("base64url");
    const state = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const [started, { code }] = await call(path + "/mock-start", {
      challenge,
      state,
    });
    assert.equal(started, 200);
    assert.equal(
      (
        await call(path, {
          code,
          verifier,
          state: randomBytes(32).toString("base64url"),
        })
      )[0],
      401,
    );
    assert.equal(
      (
        await call(path, {
          code,
          verifier: randomBytes(32).toString("base64url"),
          state,
        })
      )[0],
      401,
    );
    const [completed, result] = await call(path, {
      code,
      verifier,
      state,
      role: "admin",
    });
    assert.equal(completed, 200);
    assert.equal(result.role, "free");
    assert.equal((await call("/progress", null, result.token))[0], 200);
    assert.equal((await call(path, { code, verifier, state }))[0], 401);
  }
});
