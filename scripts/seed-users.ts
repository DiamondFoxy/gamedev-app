import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

const env = parseEnv(readFileSync(".env", "utf8"));
const accounts = [
  ["admin@test.app", "admin", "SEED_ADMIN_PASSWORD"],
  ["pro@test.app", "pro", "SEED_PRO_PASSWORD"],
  ["free@test.app", "free", "SEED_FREE_PASSWORD"],
] as const;

async function main() {
  for (const name of [
    "VITE_SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    ...accounts.map(([, , key]) => key),
  ]) {
    if (!env[name]) throw new Error("Missing " + name + " in .env.");
  }
  for (const [, , name] of accounts)
    if (env[name]!.length < 12)
      throw new Error(name + " must have at least 12 characters.");
  if (new Set(accounts.map(([, , name]) => env[name])).size !== accounts.length)
    throw new Error("Use different passwords for the test accounts.");

  const client = createClient(
    env.VITE_SUPABASE_URL!,
    env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
    },
  );
  const existing = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error } = await client.auth.admin.listUsers({
      page,
      perPage: 100,
    });
    if (error) throw error;
    for (const user of data.users) {
      if (accounts.some(([email]) => email === user.email))
        existing.set(user.email!, user.id);
    }
    if (data.users.length < 100 || existing.size === accounts.length) break;
  }
  for (const [email, role, key] of accounts) {
    const id = existing.get(email);
    const credentials = { password: env[key]!, email_confirm: true };
    const { data, error } = id
      ? await client.auth.admin.updateUserById(id, credentials)
      : await client.auth.admin.createUser({ email, ...credentials });
    if (error || !data.user)
      throw error ?? new Error("No user returned for " + email);
    const result = await client
      .from("profiles")
      .update({ role })
      .eq("id", data.user.id)
      .select("role")
      .single();
    if (result.error) throw result.error;
    console.log(email + " · " + result.data.role);
  }
}
await main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message
      : String(error?.message ?? "Account seeding failed."),
  );
  process.exitCode = 1;
});
