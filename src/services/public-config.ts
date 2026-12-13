export function validatePublicConfig(rawUrl?: string, rawKey?: string) {
  const url = rawUrl?.trim() ?? "";
  const key = rawKey?.trim() ?? "";
  const problems = [];
  if (!url) problems.push("Missing VITE_SUPABASE_URL");
  else {
    try {
      const parsed = new URL(url);
      const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(
        parsed.hostname,
      );
      if (
        (parsed.protocol !== "https:" &&
          !(parsed.protocol === "http:" && loopback)) ||
        parsed.pathname !== "/" ||
        parsed.username ||
        parsed.password ||
        parsed.search ||
        parsed.hash
      )
        throw new Error();
    } catch {
      problems.push(
        "VITE_SUPABASE_URL must be an HTTPS project URL (local development can use HTTP loopback)",
      );
    }
  }
  if (!key) problems.push("Missing VITE_SUPABASE_ANON_KEY");
  else {
    let isPublic = /^sb_publishable_[\w-]+$/.test(key);
    if (!isPublic && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) {
      try {
        isPublic =
          JSON.parse(
            atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
          ).role === "anon";
      } catch {
        // Invalid tokens are reported without logging their values.
      }
    }
    if (!isPublic)
      problems.push(
        "VITE_SUPABASE_ANON_KEY must be a publishable or legacy anon key",
      );
  }
  return problems.length
    ? { ok: false as const, problems }
    : { ok: true as const, url, key };
}
