import { timingSafeEqual } from "node:crypto";
import { env, failure, uuid } from "../_shared/server.ts";
import { syncRevenueCat } from "../_shared/revenuecat.ts";
Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const encode = new TextEncoder();
  const provided = encode.encode(request.headers.get("Authorization") ?? "");
  const secret = encode.encode(env("REVENUECAT_WEBHOOK_AUTH"));
  if (provided.length !== secret.length || !timingSafeEqual(provided, secret))
    return new Response("Unauthorized", { status: 401 });
  try {
    const { event } = await request.json();
    if (!event || typeof event.id !== "string")
      return new Response("Invalid event", { status: 400 });
    const ids: unknown[] = [
      event.app_user_id,
      event.original_app_user_id,
      ...(event.aliases ?? []),
      ...(event.transferred_from ?? []),
      ...(event.transferred_to ?? []),
    ];
    const observed = new Date();
    await Promise.all(
      [
        ...new Set(
          ids.filter(
            (id): id is string => typeof id === "string" && uuid.test(id),
          ),
        ),
      ].map((id) => syncRevenueCat(id, event.id + ":" + id, observed)),
    );
    return Response.json({ received: true });
  } catch (error) {
    return Response.json(failure(error), { status: 500 });
  }
});
