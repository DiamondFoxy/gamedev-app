import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";

const call = async (
  path,
  method = "GET",
  body,
  token,
  origin = "http://localhost",
) => {
  const response = await worker.fetch(
    new Request(origin + path, {
      method,
      body: body && JSON.stringify(body),
      headers: token ? { Authorization: "Bearer " + token } : {},
    }),
    { RELAY_MODE: "mock" },
  );
  return { status: response.status, body: await response.json() };
};

test("register, log in on two devices and merge progress recorded offline", async () => {
  const login = { username: "test-user", password: "fixture-secret-only" };
  const registered = await call("/auth/register", "POST", {
    ...login,
    displayName: "Fixture User",
  });
  assert.equal(registered.status, 201);
  assert.equal("hash" in registered.body, false);
  const first = registered.body.token;
  const second = (await call("/auth/login", "POST", login)).body.token;
  assert(second);
  await call("/progress", "PUT", { progress: { lesson: 5 } }, first);
  const offlineQueue = { lesson: 3, exercise: 1 };
  await call("/progress", "PUT", { progress: offlineQueue }, second);
  assert.deepEqual(
    (await call("/progress", "GET", undefined, first)).body.progress,
    { lesson: 5, exercise: 1 },
  );
  assert.equal(
    (await call("/progress", "GET", undefined, first + "0")).status,
    401,
  );
  assert.equal(
    (
      await call("/auth/login", "POST", {
        ...login,
        password: "fixture-wrong-only",
      })
    ).status,
    401,
  );

  const issue = await call(
    "/issues",
    "POST",
    {
      title: "Fixture issue",
      description: "Synthetic support report",
      category: "bug",
    },
    first,
  );
  assert.equal(issue.status, 201);
  const other = await call("/auth/register", "POST", {
    ...login,
    username: "other-user",
    displayName: "Other Fixture",
  });
  const commentPath = "/issues/" + issue.body.id + "/comment";
  assert.equal(
    (await call(commentPath, "POST", { comment: "Fixture" }, other.body.token))
      .status,
    404,
  );
  assert.equal(
    (await call(commentPath, "POST", { comment: "Fixture" }, second)).status,
    200,
  );
  assert.equal(
    (await call("/issues/mine", "GET", undefined, first)).body.issues[0]
      .comments.length,
    1,
  );
});

test("mock is unavailable on a public host", async () => {
  assert.equal(
    (
      await call(
        "/progress",
        "GET",
        undefined,
        undefined,
        "https://relay.example",
      )
    ).status,
    503,
  );
});
