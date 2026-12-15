import { checked, env, service, uuid } from "./server.ts";
type Entitlement = {
  expires_date?: string | null;
  grace_period_expires_date?: string | null;
  product_identifier?: string;
};
type Subscriber = {
  entitlements: Record<string, Entitlement>;
  subscriptions: Record<string, { is_sandbox?: boolean }>;
};
export async function syncRevenueCat(
  userId: string,
  eventKey: string,
  observedAt = new Date(),
) {
  if (!uuid.test(userId)) return;
  const profile = await checked(
    service().from("profiles").select("id").eq("id", userId).maybeSingle(),
  );
  if (!profile) return;
  const response = await fetch(
    "https://api.revenuecat.com/v1/subscribers/" + encodeURIComponent(userId),
    { headers: { Authorization: "Bearer " + env("REVENUECAT_SECRET_KEY") } },
  );
  if (!response.ok) throw new Error("RevenueCat subscriber request failed");
  const { subscriber } = (await response.json()) as { subscriber: Subscriber };
  const active = (value?: Entitlement) =>
    Boolean(
      value &&
      (!value.expires_date || Date.parse(value.expires_date) > Date.now()),
    );
  const creator = subscriber.entitlements[env("REVENUECAT_ENTITLEMENT")];
  const plus =
    subscriber.entitlements[
      Deno.env.get("REVENUECAT_PLUS_ENTITLEMENT") || "plus"
    ];
  const plan = active(creator) || !active(plus) ? "pro" : "plus";
  const entitlement = plan === "pro" ? creator : plus;
  const expiry = entitlement?.expires_date ?? null;
  const grace = entitlement?.grace_period_expires_date;
  const activeUntil =
    expiry && grace && Date.parse(grace) > Date.parse(expiry) ? grace : expiry;
  const sandbox =
    entitlement?.product_identifier &&
    subscriber.subscriptions[entitlement.product_identifier]?.is_sandbox;
  const enabled = Boolean(
    entitlement &&
    (!activeUntil || Date.parse(activeUntil) > Date.now()) &&
    (!sandbox || Deno.env.get("REVENUECAT_ALLOW_SANDBOX") === "true"),
  );
  await checked(
    service().rpc("apply_billing_event", {
      source: "revenuecat",
      event_key: eventKey,
      moment: observedAt.toISOString(),
      learner: userId,
      subscription: userId,
      expiration: activeUntil,
      enabled,
      plan,
    }),
  );
}
