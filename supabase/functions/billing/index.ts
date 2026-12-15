import Stripe from "npm:stripe@18";
import {
  checked,
  cors,
  env,
  failure,
  requireUser,
  service,
} from "../_shared/server.ts";
import { syncRevenueCat } from "../_shared/revenuecat.ts";

Deno.serve(async (request) => {
  const headers = cors(request);
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  const reply = (data: unknown, status = 200) =>
    Response.json(data, { status, headers });
  if (request.method !== "POST")
    return reply({ error: "Method not allowed" }, 405);
  try {
    const user = await requireUser(request);
    if (!user) return reply({ error: "Sign in required" }, 401);
    const { action, interval } = await request.json();
    if (action === "sync-mobile") {
      await syncRevenueCat(user.id, crypto.randomUUID());
      return reply({ synced: true });
    }
    if (action !== "checkout" && action !== "portal")
      return reply({ error: "Invalid billing action" }, 400);
    const stripe = new Stripe(env("STRIPE_SECRET_KEY"), {
      httpClient: Stripe.createFetchHttpClient(),
    });
    const db = service();
    const row = await checked(
      db
        .from("billing_customers")
        .select("stripe_customer")
        .eq("user_id", user.id)
        .maybeSingle(),
    );
    let customer = row?.stripe_customer;
    if (action === "portal" && !customer)
      return reply({ error: "No Stripe subscription found" }, 404);
    if (
      action === "checkout" &&
      interval !== "monthly" &&
      interval !== "yearly" &&
      interval !== "weekly"
    )
      return reply({ error: "Choose a billing interval" }, 400);
    if (!customer) {
      const created = await stripe.customers.create(
        { email: user.email, metadata: { user_id: user.id } },
        { idempotencyKey: "learner:" + user.id },
      );
      customer = created.id;
      await checked(
        db
          .from("billing_customers")
          .upsert({ user_id: user.id, stripe_customer: customer }),
      );
    }
    const destination = new URL(env("APP_URL"));
    destination.hash = "/pro";
    if (action === "portal") {
      const portal = await stripe.billingPortal.sessions.create({
        customer,
        return_url: destination.toString(),
      });
      return reply({ url: portal.url });
    }
    const subscriptions = await stripe.subscriptions.list({
      customer,
      status: "all",
      limit: 100,
    });
    if (
      subscriptions.data.some((s) =>
        ["active", "trialing", "past_due", "unpaid", "incomplete"].includes(
          s.status,
        ),
      )
    )
      return reply({ error: "Manage your existing subscription first" }, 409);
    const price = env(
      interval === "weekly"
        ? "STRIPE_PRICE_WEEKLY"
        : interval === "yearly"
          ? "STRIPE_PRICE_YEARLY"
          : "STRIPE_PRICE_MONTHLY",
    );
    const checkout = await stripe.checkout.sessions.create(
      {
        customer,
        mode: "subscription",
        line_items: [{ price, quantity: 1 }],
        client_reference_id: user.id,
        subscription_data: { metadata: { user_id: user.id } },
        success_url: destination.toString(),
        cancel_url: destination.toString(),
      },
      {
        idempotencyKey:
          "checkout:" +
          user.id +
          ":" +
          price +
          ":" +
          Math.floor(Date.now() / 1800000),
      },
    );
    if (!checkout.url) throw new Error("Missing checkout URL");
    return reply({ url: checkout.url });
  } catch (error) {
    return reply(failure(error), 500);
  }
});
