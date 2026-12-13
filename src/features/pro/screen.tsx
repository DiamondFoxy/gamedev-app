import { activateDemoPro } from "./entitlement";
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
const features: [string, boolean][] = [
  ["Beginner Paths, Hover Tooltips & Glossary", true],
  ["Advanced Paths (Unreal Engine 5, Publishing)", false],
  ["Downloadable Starter Projects", false],
  ["Unity & Unreal In-Editor Helper Plugin", false],
  ["Advanced Code Lab & Creator Tier Badge", false],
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
  };
  const pro = canRead(role, true);
  const amount = formatPrice(price, pricing.currency);
  const savings = Math.round(
    100 * (1 - pricing.yearly / (pricing.monthly * 12)),
  );
  return (
    <div className="pricing stack">
      <Heading
        title="Simple, Friendly Pricing"
        subtitle="Start building your first game completely free. Upgrade to Creator Tier when you’re ready for advanced engine paths, starter projects, and in-editor helpers."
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
      <div className="split">
        <Card className="plan">
          <Badge pro={false} />
          <h3>Starter Learner</h3>
          <h2>{formatPrice(0, pricing.currency)} / forever</h2>
          <ul>
            {featureList(plans.freeFeatures, freeFeatures).map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          {pro ? (
            <Link className="button" to="/paths">
              Browse learning paths
            </Link>
          ) : (
            <Button disabled>Current Free Plan</Button>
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
      <h2>Free vs Creator Tier Comparison</h2>
      <Card className="admin-scroll">
        <table className="plan-comparison">
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col">Free</th>
              <th scope="col" className="gold">
                Creator Tier
              </th>
            </tr>
          </thead>
          <tbody>
            {features.map(([name, free]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td className={free ? "teal" : "muted"}>
                  {free ? "Included" : "—"}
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
