import { createClient } from "npm:@supabase/supabase-js@2";
export const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error("Missing " + name);
  return value;
};
export const service = () =>
  createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });
export const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function requireUser(request: Request) {
  const token = /^Bearer (.+)$/i.exec(
    request.headers.get("Authorization") ?? "",
  )?.[1];
  if (!token) return null;
  const { data, error } = await service().auth.getUser(token);
  return error ? null : data.user;
}
export function cors(request: Request) {
  const origin = request.headers.get("origin") ?? "";
  const origins = (
    Deno.env.get("APP_ALLOWED_ORIGINS") ||
    "http://localhost:1420,http://127.0.0.1:1420,tauri://localhost,http://tauri.localhost,https://tauri.localhost"
  )
    .split(",")
    .map((s) => s.trim());
  const appUrl = Deno.env.get("APP_URL");
  if (appUrl) origins.push(new URL(appUrl).origin);
  return {
    "Access-Control-Allow-Origin": origins.includes(origin) ? origin : "null",
    "Access-Control-Allow-Headers":
      "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}
export function failure(error: unknown) {
  console.error(error instanceof Error ? error.name : "Error");
  return { error: "The billing operation could not be completed." };
}
export async function checked<T extends { data: unknown; error: unknown }>(
  request: PromiseLike<T>,
): Promise<T["data"]> {
  const response = await request;
  if (response.error) throw response.error;
  return response.data;
}
