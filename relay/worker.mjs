import { argon2id, argon2Verify } from "hash-wasm";
import { oauthHealth, oauthRoute } from "./oauth.mjs";

const bytes = new TextEncoder();
const limit = 64 * 1024;
const authLimits = new Map();
const users = new Map();
const mockCodes = new Map();
const mockIdentities = new Map();
const histories = new Map();
const issues = new Map();
const reply = (body, status = 200) => Response.json(body, { status });
const error = (message, status) => reply({ error: message }, status);
const unauthorized = () => error("Sign in required.", 401);
const options = {
  parallelism: 1,
  iterations: 2,
  memorySize: 19456,
  hashLength: 32,
  outputType: "encoded",
};
const fail = (seconds) =>
  error("Too many attempts. Try again in " + seconds + " seconds.", 429);

async function sign(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return [
    ...new Uint8Array(
      await crypto.subtle.sign("HMAC", key, bytes.encode(value)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
function equal(a, b) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++)
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}
async function session(request, secret) {
  const match = /^Bearer ([\w-]+)\.(\d+)\.([a-f0-9]{64})$/.exec(
    request.headers.get("authorization") ?? "",
  );
  if (!match || Number(match[2]) <= Date.now()) return;
  const [, id, expiry, digest] = match;
  if (equal(digest, await sign(secret, id + "." + expiry))) return id;
}
function rateLimit(request, username) {
  const now = Date.now();
  for (const [key, value] of authLimits)
    if (value.until <= now) authLimits.delete(key);
  const keys = [
    "client:" + (request.headers.get("CF-Connecting-IP") ?? "local"),
    "user:" + username,
  ];
  for (const [index, key] of keys.entries()) {
    const state = authLimits.get(key) ?? { count: 0, until: now + 60000 };
    if (state.count >= (index ? 8 : 40) || authLimits.size >= 4096)
      return false;
    state.count++;
    authLimits.set(key, state);
  }
  return true;
}
async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw Error("Missing request body.");
  const decoder = new TextDecoder();
  let size = 0,
    text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw Error("Request too large.");
    }
    text += decoder.decode(value, { stream: true });
  }
  const body = JSON.parse(text + decoder.decode());
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw Error("Expected a JSON object.");
  return body;
}
const validText = (value, max) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const mockSecret = "local-test-only-change-for-any-other-mode";

async function route(request, env) {
  // This store is only available in local development. A deployed Worker never accepts the mock flag.
  if (
    env.RELAY_MODE !== "mock" ||
    !["localhost", "127.0.0.1"].includes(new URL(request.url).hostname)
  ) {
    return error("Relay storage is not configured.", 503);
  }
  const secret = env.SESSION_SECRET || mockSecret;
  const { pathname } = new URL(request.url);
  const method = request.method;
  const oauth = /^\/auth\/oauth\/(google|github)(\/mock-start)?$/.exec(
    pathname,
  );
  if (method === "POST" && oauth) {
    const [, provider, start] = oauth;
    if (!rateLimit(request, "oauth:" + provider)) return fail(60);
    const body = await readBody(request);
    if (
      typeof body.state !== "string" ||
      !/^[A-Za-z0-9_-]{32,128}$/.test(body.state)
    )
      return error("Invalid OAuth state.", 400);
    if (start) {
      if (
        typeof body.challenge !== "string" ||
        !/^[A-Za-z0-9_-]{43}$/.test(body.challenge)
      )
        return error("Invalid PKCE challenge.", 400);
      for (const [code, ticket] of mockCodes)
        if (ticket.expires <= Date.now()) mockCodes.delete(code);
      if (mockCodes.size >= 128) return fail(60);
      const code = crypto.randomUUID();
      mockCodes.set(code, {
        provider,
        state: body.state,
        challenge: body.challenge,
        expires: Date.now() + 60_000,
      });
      return reply({ code, state: body.state });
    }
    const ticket = mockCodes.get(body.code);
    if (
      !ticket ||
      ticket.provider !== provider ||
      ticket.state !== body.state ||
      ticket.expires <= Date.now()
    )
      return error("OAuth code is invalid or expired.", 401);
    if (
      typeof body.verifier !== "string" ||
      !/^[A-Za-z0-9._~-]{43,128}$/.test(body.verifier)
    )
      return error("Invalid PKCE verifier.", 400);
    const hash = new Uint8Array(
      await crypto.subtle.digest("SHA-256", bytes.encode(body.verifier)),
    );
    const challenge = btoa(String.fromCharCode(...hash))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
    if (
      !equal(ticket.challenge, challenge) ||
      mockCodes.get(body.code) !== ticket
    )
      return error("OAuth verifier did not match.", 401);
    mockCodes.delete(body.code);
    // The identity belongs to the local provider fixture. Never trust identity data from the request.
    if (!mockIdentities.has(provider))
      mockIdentities.set(provider, crypto.randomUUID());
    const id = mockIdentities.get(provider);
    const claims = id + "." + (Date.now() + 86400000);
    return reply({
      id,
      role: "free",
      provider,
      token: claims + "." + (await sign(secret, claims)),
    });
  }
  if (
    method === "POST" &&
    ["/auth/register", "/auth/login"].includes(pathname)
  ) {
    const body = await readBody(request);
    const username =
      typeof body.username === "string"
        ? body.username.normalize("NFKC").trim().toLowerCase()
        : "";
    if (
      !/^[\p{L}\p{N}_.-]{3,48}$/u.test(username) ||
      !validText(body.password, 256) ||
      body.password.length < 8
    ) {
      return error("Enter a valid username and password.", 400);
    }
    if (!rateLimit(request, username)) return fail(60);
    let user = users.get(username);
    if (pathname.endsWith("/register")) {
      if (!validText(body.displayName, 100))
        return error("Enter a display name.", 400);
      if (user) return error("Username unavailable.", 409);
      const hash = await argon2id({
        ...options,
        password: body.password,
        salt: crypto.getRandomValues(new Uint8Array(16)),
      });
      if (users.has(username)) return error("Username unavailable.", 409);
      user = {
        id: crypto.randomUUID(),
        username,
        displayName: body.displayName.trim(),
        role: "free",
        hash,
      };
      users.set(username, user);
    } else {
      if (!user) {
        await argon2id({
          ...options,
          password: body.password,
          salt: crypto.getRandomValues(new Uint8Array(16)),
        });
        return error("Invalid credentials.", 401);
      }
      if (!(await argon2Verify({ password: body.password, hash: user.hash })))
        return error("Invalid credentials.", 401);
    }
    const claims = user.id + "." + (Date.now() + 86400000);
    return reply(
      {
        id: user.id,
        role: user.role,
        token: claims + "." + (await sign(secret, claims)),
      },
      pathname.endsWith("/register") ? 201 : 200,
    );
  }
  const owner = await session(request, secret);
  if (!owner) return unauthorized();
  if (pathname === "/progress" && method === "GET") {
    return reply({ progress: histories.get(owner) ?? {} });
  }
  if (pathname === "/progress" && method === "PUT") {
    const { progress } = await readBody(request);
    if (!progress || typeof progress !== "object" || Array.isArray(progress))
      return error("Expected a progress map.", 400);
    const rows = Object.entries(progress);
    if (
      rows.length > 500 ||
      rows.some(
        ([key, value]) =>
          !/^[a-z0-9:-]{1,120}$/i.test(key) ||
          !Number.isSafeInteger(value) ||
          value < 0,
      )
    ) {
      return error("Invalid progress map.", 400);
    }
    const previous = histories.get(owner) ?? {};
    const merged = { ...previous };
    for (const [key, value] of rows)
      merged[key] = Math.max(merged[key] ?? 0, value);
    if (Object.keys(merged).length > 10000)
      return error("Too many progress entries.", 413);
    histories.set(owner, merged);
    return reply({ progress: merged });
  }
  if (pathname === "/issues" && method === "POST") {
    const body = await readBody(request);
    if (
      !validText(body.title, 120) ||
      !validText(body.description, 6000) ||
      !["bug", "content", "feature", "account"].includes(body.category)
    )
      return error("Invalid issue.", 400);
    const issue = {
      id: crypto.randomUUID(),
      title: body.title,
      description: body.description,
      category: body.category,
      status: "Open",
      comments: [],
    };
    issues.set(issue.id, { owner, issue });
    return reply(issue, 201);
  }
  if (pathname === "/issues/mine" && method === "GET")
    return reply({
      issues: [...issues.values()]
        .filter((row) => row.owner === owner)
        .map((row) => row.issue),
    });
  const path = /^\/issues\/([\w-]+)\/comment$/.exec(pathname);
  if (path && method === "POST") {
    const row = issues.get(path[1]);
    if (!row || row.owner !== owner) return error("Report not found.", 404);
    const { comment } = await readBody(request);
    if (!validText(comment, 4000)) return error("Enter a comment.", 400);
    row.issue.comments.push({ text: comment, at: new Date().toISOString() });
    return reply(row.issue);
  }
  return error("Route not found.", 404);
}
export default {
  async fetch(request, env) {
    if (request.method === "GET" && new URL(request.url).pathname === "/health")
      return oauthHealth(env);
    try {
      return (
        (await oauthRoute(request, env, {
          sign,
          verify: session,
          readBody,
          limit: rateLimit,
        })) ?? (await route(request, env))
      );
    } catch (err) {
      if (
        err instanceof SyntaxError ||
        [
          "Expected a JSON object.",
          "Missing request body.",
          "Request too large.",
        ].includes(err.message)
      )
        return error("Invalid request body.", 400);
      return error("Unable to complete the request.", 500);
    }
  },
};
