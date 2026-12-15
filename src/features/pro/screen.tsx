import { activateDemoPlan, activateDemoPro } from "./entitlement";
import { hasFeature } from "./plans";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Button, Card, Heading } from "../../components/ui";
import { useSession } from "../account/session";
import { formatPrice, useAppSettings } from "../account/settings-data";
import { InlineText, useDraftValue } from "../admin/inline";
import { canRead, type Role } from "../learning/model";
import { recordStudyAction } from "../create/study-model";

const freeFeatures = [
  "Visual scripting editor and two game projects",
  "Playable Web export",
  "Beginner learning paths (Game Design, Unity, Godot, 2D Art)",
  "Interactive glossary tooltips in lessons",
  "Searchable Game Dev Glossary",
  "Step checkmarks and progress tracking",
  "Daily, weekly and monthly gem rewards",
];
const proFeatures = [
  "Everything in Free",
  "Unlimited visual scripting projects",
  "Advanced paths (Unreal Engine 5, Publishing)",
  "Downloadable starter projects",
  "In-editor Helper Plugin for Unity and Unreal",
  "Advanced Code Lab exercises and appearance settings",
  "Gold Creator Tier badge",
];
const plusFeatures = [
  "Everything in Free",
  "Advanced paths (Unreal Engine 5, Publishing)",
  "Advanced Code Lab exercises",
  "Unity & Unreal plugin: your progress and steps inside the editor",
  "Pay weekly, cancel any week",
];
const features: [string, boolean, boolean][] = [
  ["Beginner Paths, Hover Tooltips & Glossary", true, true],
  ["Advanced Paths (Unreal Engine 5, Publishing)", false, true],
  ["Advanced Code Lab", false, true],
  ["Unity & Unreal In-Editor Plugin", false, true],
  ["Downloadable Starter Projects", false, false],
  ["Unlimited Projects & Appearance Settings", false, false],
  ["Certificates & Creator Tier Badge", false, false],
];
function featureList(value: unknown, fallback: string[]) {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
    ? (value as string[])
    : fallback;
}
export function Pricing({ role }: { role: Role }) {
  const creatorPrice = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = creatorPrice.current;
    if (!heading) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) recordStudyAction("pricing");
    });
    observer.observe(heading);
    return () => observer.disconnect();
  }, []);
  const session = useSession((state) => state.user);
  const { pricing, app } = useAppSettings().data;
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const price = useDraftValue(
    { scope: "pricing", item: "pricing", field: period },
    pricing[period],
  );
  const plans = pricing as typeof pricing & {
    freeFeatures?: unknown;
    proFeatures?: unknown;
    plusFeatures?: unknown;
    weekly?: number;
  };
  const weeklyPrice = useDraftValue(
    { scope: "pricing", item: "pricing", field: "weekly" },
    plans.weekly ?? 1,
  );
  const pro = hasFeature(role, "starterProjects");
  const plus = canRead(role, true);
  const amount = formatPrice(price, pricing.currency);
  const savings = Math.round(
    100 * (1 - pricing.yearly / (pricing.monthly * 12)),
  );
  return (
    <div className="pricing stack">
      <Heading
        title="Simple, Friendly Pricing"
        subtitle="Start building your first game completely free. Learner Plus opens advanced paths and the engine plugin for a small weekly price. Creator Tier adds starter projects, unlimited projects and certificates."
      />
      <div className="bar pricing-toggle">
        <Button
          aria-pressed={period === "monthly"}
          data-guide-target="monthly"
          onClick={() => setPeriod("monthly")}
        >
          Monthly
        </Button>
        <Button
          aria-pressed={period === "yearly"}
          onClick={() => setPeriod("yearly")}
        >
          Yearly{savings > 0 ? " (Save " + savings + "%)" : ""}
        </Button>
      </div>
      <div className="plans">
        <Card className="plan">
          <Badge pro={false} />
          <h3>Starter Learner</h3>
          <h2>{formatPrice(0, pricing.currency)} / forever</h2>
          <ul>
            {featureList(plans.freeFeatures, freeFeatures).map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          {plus ? (
            <Link className="button" to="/paths">
              Browse learning paths
            </Link>
          ) : (
            <Button disabled>Current Free Plan</Button>
          )}
        </Card>
        <Card className="plan plus-plan">
          <span className="badge free">New · Cheapest way in</span>
          <h3>
            Learner Plus{" "}
            <InlineText
              buttonOnly
              numeric
              target={{ scope: "pricing", item: "pricing", field: "weekly" }}
              value={String(weeklyPrice)}
            />
          </h3>
          <h2>{formatPrice(weeklyPrice, pricing.currency)} / week</h2>
          <ul>
            {featureList(plans.plusFeatures, plusFeatures).map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          {pro ? (
            <Button disabled>Included in your plan</Button>
          ) : plus ? (
            <Button disabled>Current Learner Plus Plan</Button>
          ) : (
            <Button onClick={() => activateDemoPlan("plus", session?.id)}>
              Get Learner Plus · Demo
            </Button>
          )}
        </Card>
        <Card className="plan pro-plan">
          <span className="badge pro">Creator Tier · Most popular</span>
          <h3>
            Creator Tier{" "}
            <InlineText
              buttonOnly
              numeric
              target={{ scope: "pricing", item: "pricing", field: period }}
              value={String(price)}
            />
          </h3>
          <h2 ref={creatorPrice}>
            {amount} / {period === "monthly" ? "month" : "year"}
          </h2>
          <ul>
            {featureList(plans.proFeatures, proFeatures).map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          {pro ? (
            <Link className="button primary" to="/code-lab">
              Open Code Lab
            </Link>
          ) : (
            <Button
              variant="primary"
              onClick={() => activateDemoPro(session?.id)}
            >
              Upgrade to Creator Tier · Demo
            </Button>
          )}
          {app.unlockProForEveryone && (
            <p className="small muted">Free during testing</p>
          )}
        </Card>
      </div>
      <h2>Compare plans</h2>
      <Card className="admin-scroll">
        <table className="plan-comparison">
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col">Free</th>
              <th scope="col">Learner Plus</th>
              <th scope="col" className="gold">
                Creator Tier
              </th>
            </tr>
          </thead>
          <tbody>
            {features.map(([name, free, weekly]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td className={free ? "teal" : "muted"}>
                  {free ? "Included" : "—"}
                </td>
                <td className={weekly ? "teal" : "muted"}>
                  {weekly ? "Included" : "—"}
                </td>
                <td className="teal">Included</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
