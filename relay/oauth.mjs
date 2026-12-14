const encoder = new TextEncoder();
const bytes = (length = 32) => crypto.getRandomValues(new Uint8Array(length));
const base64url = (value) =>
  btoa(String.fromCharCode(...value))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const random = () => base64url(bytes());
const digest = async (value) =>
  base64url(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", encoder.encode(value)),
    ),
  );
const opaque = (value) =>
  typeof value === "string" && /^[\w-]{43}$/.test(value);
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};
const reply = (body, status = 200) => Response.json(body, { status, headers });
const fail = (error, status = 400) => reply({ error }, status);
const redirect = (url) =>
  new Response(null, {
    status: 302,
    headers: { ...headers, Location: String(url) },
  });
const providerConfig = {
  google: {
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    scope: "openid email profile",
  },
  github: {
    authorize: "https://github.com/login/oauth/authorize",
    token: "https://github.com/login/oauth/access_token",
    scope: "read:user user:email",
  },
};

export function oauthHealth(env) {
  const origin = (() => {
    try {
      const supplied = new URL(env.RELAY_PUBLIC_URL);
      return supplied.protocol === "https:" ? supplied.origin : null;
    } catch {
      return null;
    }
  })();
  return reply({
    ok: true,
    storageConfigured: Boolean(env.OAUTH_DB),
    sessionConfigured:
      typeof env.SESSION_SECRET === "string" && env.SESSION_SECRET.length >= 32,
    webReturn: env.OAUTH_WEB_RETURN || null,
    providers: Object.fromEntries(
      Object.entries(providerConfig).map(([name, provider]) => [
        name,
        {
          configured: Boolean(credentials(env, name)),
          callback: origin ? origin + "/auth/" + name + "/callback" : null,
          scopes: provider.scope.split(" "),
        },
      ]),
    ),
  });
}

function appReturn(raw, web) {
  try {
    const url = new URL(raw);
    if (url.username || url.password || url.search || url.hash) return;
    if (
      url.protocol === "http:" &&
      url.hostname === "127.0.0.1" &&
      Number(url.port) >= 1024 &&
      url.pathname === "/callback"
    )
      return url;
    if (url.href === "gamedevlearning://auth/callback") return url;
    if (url.protocol === "https:" && url.href === web) return url;
  } catch {
    // Unknown callback addresses are rejected before leaving the relay.
  }
}
function credentials(env, provider) {
  const prefix = provider.toUpperCase();
  const client_id = env[prefix + "_CLIENT_ID"];
  const client_secret = env[prefix + "_CLIENT_SECRET"];
  return client_id && client_secret ? { client_id, client_secret } : undefined;
}
async function put(db, id, provider, value, seconds) {
  await db
    .prepare("DELETE FROM oauth_attempts WHERE expires <= ?")
    .bind(Date.now())
    .run();
  await db
    .prepare("INSERT INTO oauth_attempts VALUES (?, ?, ?, ?)")
    .bind(id, provider, JSON.stringify(value), Date.now() + seconds * 1000)
    .run();
}
async function take(db, id, provider) {
  if (!opaque(id)) return;
  const row = await db
    .prepare(
      "DELETE FROM oauth_attempts WHERE id=? AND provider=? AND expires>? RETURNING value",
    )
    .bind(id, provider, Date.now())
    .first();
  return row ? JSON.parse(row.value) : undefined;
}
async function read(fetcher, url, init) {
  const response = await fetcher(url, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error("The sign-in provider rejected the request.");
  return response.json();
}
const form = (body) => ({
  method: "POST",
  body: new URLSearchParams(body),
  headers: { Accept: "application/json", "User-Agent": "Game-Dev-Learning" },
});

async function profile(fetcher, provider, token) {
  const options = {
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/json",
      "User-Agent": "Game-Dev-Learning",
    },
  };
  let identity;
  if (provider === "google") {
    const row = await read(
      fetcher,
      "https://openidconnect.googleapis.com/v1/userinfo",
      options,
    );
    identity = {
      subject: row.sub,
      email: row.email_verified === true ? row.email : "",
      name: row.name,
      avatar: row.picture,
    };
  } else {
    const [row, emails] = await Promise.all([
      read(fetcher, "https://api.github.com/user", options),
      read(fetcher, "https://api.github.com/user/emails", options),
    ]);
    identity = {
      subject: String(row.id ?? ""),
      email: Array.isArray(emails)
        ? emails.find(
            (email) => email.primary === true && email.verified === true,
          )?.email
        : "",
      name: row.name || row.login,
      avatar: row.avatar_url,
    };
  }
  if (
    typeof identity.subject !== "string" ||
    !identity.subject ||
    identity.subject.length > 128 ||
    typeof identity.email !== "string" ||
    identity.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity.email)
  )
    throw Error("This provider account must have a verified email address.");
  return {
    subject: identity.subject,
    email: identity.email.toLowerCase(),
    name: String(identity.name || identity.email.split("@")[0]).slice(0, 80),
    avatar:
      typeof identity.avatar === "string" &&
      identity.avatar.startsWith("https://")
        ? identity.avatar.slice(0, 400)
        : "",
  };
}
async function associate(db, provider, person) {
  const existing = await db
    .prepare(
      "SELECT owner FROM oauth_identities WHERE provider=? AND subject=?",
    )
    .bind(provider, person.subject)
    .first("owner");
  if (existing) return existing;
  const id = crypto.randomUUID();
  await db.batch([
    db
      .prepare(
        "INSERT INTO oauth_users(id,email,name,avatar) VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING",
      )
      .bind(id, person.email, person.name, person.avatar),
    db
      .prepare(
        "INSERT INTO oauth_identities(provider,subject,owner) SELECT ?,?,id FROM oauth_users WHERE email=? ON CONFLICT(provider,subject) DO NOTHING",
      )
      .bind(provider, person.subject, person.email),
  ]);
  return db
    .prepare(
      "SELECT owner FROM oauth_identities WHERE provider=? AND subject=?",
    )
    .bind(provider, person.subject)
    .first("owner");
}
async function account(db, id) {
  const user = await db
    .prepare("SELECT id,email,name,avatar FROM oauth_users WHERE id=?")
    .bind(id)
    .first();
  if (!user) return;
  const links = await db
    .prepare(
      "SELECT DISTINCT provider FROM oauth_identities WHERE owner=? ORDER BY provider",
    )
    .bind(id)
    .all();
  return {
    ...user,
    providers: links.results.map(({ provider }) => provider),
    role: "free",
  };
}

export async function oauthRoute(
  request,
  env,
  { sign, verify, readBody, limit, fetcher = fetch },
) {
  const url = new URL(request.url);
  const match =
    /^\/auth\/(google|github)\/(start|callback|device-start|device-poll)$/.exec(
      url.pathname,
    );
  if (!match && !["/auth/exchange", "/auth/session"].includes(url.pathname))
    return;
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (
    !env.OAUTH_DB ||
    !env.SESSION_SECRET ||
    env.SESSION_SECRET.length < 32 ||
    !env.RELAY_PUBLIC_URL ||
    !env.OAUTH_WEB_RETURN
  )
    return fail("Social sign-in isn’t set up yet.", 503);
  const db = env.OAUTH_DB;
  if (!limit(request, "social:" + url.pathname))
    return fail("Too many attempts. Try again shortly.", 429);
  if (url.pathname === "/auth/session" && request.method === "GET") {
    const id = await verify(request, env.SESSION_SECRET);
    const user = id && (await account(db, id));
    return user ? reply({ user }) : fail("Sign in again.", 401);
  }
  const issue = async (id) => {
    const user = await account(db, id);
    const claims = id + "." + (Date.now() + 30 * 86400000);
    return reply({
      user,
      token: claims + "." + (await sign(env.SESSION_SECRET, claims)),
    });
  };
  if (url.pathname === "/auth/exchange" && request.method === "POST") {
    const { code, state, verifier } = await readBody(request);
    if (![code, state, verifier].every(opaque))
      return fail("Invalid sign-in response.");
    const ticketKey = await digest(
      code + "." + state + "." + (await digest(verifier)),
    );
    const ticket = await take(db, ticketKey, "exchange");
    return ticket
      ? issue(ticket.id)
      : fail("This sign-in code expired or was already used.", 401);
  }
  if (!match) return fail("Method not allowed.", 405);
  const [, provider, action] = match;
  const config = providerConfig[provider];
  const client = credentials(env, provider);
  if (!client)
    return fail(
      (provider === "google" ? "Google" : "GitHub") +
        " sign-in isn’t set up yet.",
      503,
    );
  const callback = new URL(
    "/auth/" + provider + "/callback",
    env.RELAY_PUBLIC_URL,
  ).href;
  if (action === "start" && request.method === "GET") {
    const state = url.searchParams.get("state");
    const challenge = url.searchParams.get("challenge");
    const target = appReturn(
      url.searchParams.get("return"),
      env.OAUTH_WEB_RETURN,
    );
    if (!target || !opaque(state) || !opaque(challenge))
      return fail("Invalid sign-in return address or request.");
    if (url.searchParams.get("check") === "1")
      return reply({ available: true });
    const providerState = random();
    const verifier = random();
    await put(
      db,
      providerState,
      provider,
      { state, challenge, verifier, target: target.href },
      600,
    );
    const authorize = new URL(config.authorize);
    authorize.search = new URLSearchParams({
      client_id: client.client_id,
      redirect_uri: callback,
      response_type: "code",
      scope: config.scope,
      state: providerState,
      code_challenge_method: "S256",
      code_challenge: await digest(verifier),
    });
    return redirect(authorize);
  }
  if (action === "callback" && request.method === "GET") {
    const attempt = await take(db, url.searchParams.get("state"), provider);
    if (!attempt)
      return fail("This sign-in request expired. Start again from the app.");
    const target = new URL(attempt.target);
    target.searchParams.set("oauth_state", attempt.state);
    try {
      const code = url.searchParams.get("code");
      if (!code || url.searchParams.has("error")) {
        target.searchParams.set(
          "oauth_error",
          provider === "google" ? "google-test-user" : "denied",
        );
        return redirect(target);
      }
      const token = await read(
        fetcher,
        config.token,
        form({
          ...client,
          code,
          redirect_uri: callback,
          grant_type: "authorization_code",
          code_verifier: attempt.verifier,
        }),
      );
      if (typeof token.access_token !== "string" || !token.access_token)
        throw Error("No provider access token.");
      const person = await profile(fetcher, provider, token.access_token);
      const id = await associate(db, provider, person);
      const once = random();
      await put(
        db,
        await digest(once + "." + attempt.state + "." + attempt.challenge),
        "exchange",
        { id },
        60,
      );
      target.searchParams.set("oauth_code", once);
    } catch {
      target.searchParams.set("oauth_error", "verification");
    }
    return redirect(target);
  }
  if (
    provider === "github" &&
    action === "device-start" &&
    request.method === "POST"
  ) {
    const { state, challenge } = await readBody(request);
    if (!opaque(state) || !opaque(challenge))
      return fail("Invalid device sign-in request.");
    const device = await read(
      fetcher,
      "https://github.com/login/device/code",
      form({
        client_id: client.client_id,
        scope: config.scope,
      }),
    );
    if (
      !device.device_code ||
      !device.user_code ||
      device.verification_uri !== "https://github.com/login/device"
    )
      return fail("Turn on Device Flow in the GitHub OAuth App settings.", 503);
    const id = random();
    const interval = Math.max(5, Math.min(Number(device.interval) || 5, 60));
    const expires =
      Date.now() + Math.min(Number(device.expires_in) || 900, 900) * 1000;
    await put(
      db,
      id,
      "device",
      {
        state,
        challenge,
        deviceCode: device.device_code,
        expires,
        interval,
        next: Date.now() + interval * 1000,
      },
      (expires - Date.now()) / 1000,
    );
    return reply({
      id,
      userCode: device.user_code,
      verificationUrl: device.verification_uri,
      interval,
      expires,
    });
  }
  if (
    provider === "github" &&
    action === "device-poll" &&
    request.method === "POST"
  ) {
    const { id, state, verifier } = await readBody(request);
    if (![id, state, verifier].every(opaque))
      return fail("Invalid device sign-in request.");
    const row = await db
      .prepare(
        "SELECT value FROM oauth_attempts WHERE id=? AND provider='device' AND expires>?",
      )
      .bind(id, Date.now())
      .first();
    if (!row) return fail("This device code expired.", 401);
    const saved = JSON.parse(row.value);
    if (saved.state !== state || saved.challenge !== (await digest(verifier)))
      return fail("Invalid device sign-in proof.", 401);
    if (saved.next > Date.now())
      return reply({ pending: true, interval: saved.interval });
    const attempt = await take(db, id, "device");
    if (!attempt)
      return fail("Device sign-in request is already being checked.", 409);
    const token = await read(
      fetcher,
      config.token,
      form({
        client_id: client.client_id,
        device_code: attempt.deviceCode,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      }),
    );
    if (
      token.error === "authorization_pending" ||
      token.error === "slow_down"
    ) {
      if (token.error === "slow_down") attempt.interval += 5;
      attempt.next = Date.now() + attempt.interval * 1000;
      await put(
        db,
        id,
        "device",
        attempt,
        (attempt.expires - Date.now()) / 1000,
      );
      return reply({ pending: true, interval: attempt.interval });
    }
    if (typeof token.access_token !== "string" || !token.access_token)
      return fail("GitHub device authorization ended. Start again.", 401);
    const person = await profile(fetcher, provider, token.access_token);
    const owner = await associate(db, provider, person);
    const code = random();
    await put(
      db,
      await digest(code + "." + state + "." + attempt.challenge),
      "exchange",
      { id: owner },
      60,
    );
    return reply({ code });
  }
  return fail("Method not allowed.", 405);
}
