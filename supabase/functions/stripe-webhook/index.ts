import Stripe from "npm:stripe@18";
import { checked, env, failure, service } from "../_shared/server.ts";
Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });
  const stripe = new Stripe(env("STRIPE_SECRET_KEY"), {
    httpClient: Stripe.createFetchHttpClient(),
  });
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      await request.text(),
      signature,
      env("STRIPE_WEBHOOK_SECRET"),
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  try {
    const db = service();
    const moment = new Date(event.created * 1000).toISOString();
    if (event.type === "invoice.paid") {
      const invoice = event.data.object;
      const stripeCustomer =
        typeof invoice.customer === "string"
          ? invoice.customer
          : invoice.customer?.id;
      const owner = stripeCustomer
        ? await checked(
            db
              .from("billing_customers")
              .select("user_id")
              .eq("stripe_customer", stripeCustomer)
              .maybeSingle(),
          )
        : null;
      if (owner && invoice.status === "paid")
        await checked(
          db.rpc("apply_billing_event", {
            source: "stripe",
            event_key: "invoice:" + invoice.id,
            moment,
            learner: null,
            subscription: null,
            expiration: null,
            enabled: false,
            amount: invoice.amount_paid,
            currency_code: invoice.currency,
          }),
        );
    }
    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscription = await stripe.subscriptions.retrieve(
        event.data.object.id,
      );
      const customer =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id;
      const mapping = await checked(
        db
          .from("billing_customers")
          .select("user_id")
          .eq("stripe_customer", customer)
          .maybeSingle(),
      );
      if (mapping) {
        const plans: Record<string, "plus" | "pro"> = {
          [env("STRIPE_PRICE_MONTHLY")]: "pro",
          [env("STRIPE_PRICE_YEARLY")]: "pro",
        };
        const weekly = Deno.env.get("STRIPE_PRICE_WEEKLY");
        if (weekly) plans[weekly] = "plus";
        const items = subscription.items.data.filter(
          (item) => item.price.id in plans,
        );
        const plan = items.some((item) => plans[item.price.id] === "pro")
          ? "pro"
          : "plus";
        const expiry = Math.max(
          0,
          ...items.map((item) => item.current_period_end),
        );
        await checked(
          db.rpc("apply_billing_event", {
            source: "stripe",
            event_key: event.id,
            moment,
            learner: mapping.user_id,
            subscription: subscription.id,
            expiration: expiry ? new Date(expiry * 1000).toISOString() : null,
            enabled:
              expiry > 0 &&
              ["active", "trialing"].includes(subscription.status),
            plan,
          }),
        );
      }
    }
    return Response.json({ received: true });
  } catch (error) {
    return Response.json(failure(error), { status: 500 });
  }
});
