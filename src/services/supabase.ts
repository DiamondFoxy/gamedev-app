import type { SupabaseClient } from "@supabase/supabase-js";

function disabledCloudProvider(): SupabaseClient | null {
  return null;
}
export const supabase = disabledCloudProvider();
export function backend(): SupabaseClient {
  throw new Error("This feature needs a configured online service.");
}

export async function checked<
  T extends { data: unknown; error: { message: string } | null },
>(request: PromiseLike<T>): Promise<T["data"]> {
  const { data, error } = await request;
  if (error) throw Object.assign(new Error(error.message), error);
  return data;
}
export async function mediaUrl(path: string) {
  if (!path.startsWith("pro-media/")) return path;
  const url = await checked(
    backend().storage.from("pro-media").createSignedUrl(path.slice(10), 900),
  );
  return url?.signedUrl ?? "";
}
