import type { CSSProperties } from "react";
import {
  Award,
  BookOpen,
  Bot,
  Crown,
  Flame,
  Gamepad2,
  Ghost,
  Heart,
  Rocket,
  Star,
  Sword,
  Trophy,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { presets } from "../settings/themes";
import type { ShopItem } from "./model";
import type { CourseBadge } from "./collection";

const icons: Record<string, LucideIcon> = {
  Gamepad2,
  Heart,
  Rocket,
  Sword,
  Ghost,
  Bot,
  WandSparkles,
  Crown,
  Flame,
  Trophy,
  Star,
};
const gradient = (colors: string[] = []) =>
  colors.length > 1
    ? "linear-gradient(135deg, " + colors.join(", ") + ")"
    : (colors[0] ?? "var(--accent)");

/** A round profile icon earned or bought in the Rewards shop. */
export function ProfileIcon({
  item,
  size = 48,
  label,
}: {
  item: ShopItem;
  size?: number;
  label?: string;
}) {
  const Glyph = icons[item.icon ?? ""] ?? Star;
  return (
    <span
      className="profile-icon"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size, background: gradient(item.colors) }}
    >
      <Glyph size={Math.round(size * 0.5)} />
    </span>
  );
}

export const bannerStyle = (item?: ShopItem): CSSProperties | undefined =>
  item?.colors ? { backgroundImage: gradient(item.colors) } : undefined;

export function CourseBadgeIcon({
  badge,
  size = 40,
}: {
  badge: CourseBadge;
  size?: number;
}) {
  return (
    <span
      className={"course-badge" + (badge.done ? " earned" : "")}
      title={
        badge.done
          ? badge.title + " · finished"
          : badge.title +
            " · " +
            badge.finished +
            " of " +
            badge.total +
            " lessons"
      }
      style={
        { width: size, height: size, "--badge": badge.color } as CSSProperties
      }
    >
      <Award size={Math.round(size * 0.55)} />
    </span>
  );
}

/** The picture at the top of a Rewards shop card. */
export function RewardPreview({ item }: { item: ShopItem }) {
  if (item.kind === "course")
    return (
      <div className="reward-preview course">
        <BookOpen size={40} />
        <span>3 lessons · 6 tasks</span>
      </div>
    );
  if (item.kind === "icon")
    return (
      <div className="reward-preview">
        <ProfileIcon item={item} size={72} />
      </div>
    );
  if (item.kind === "banner")
    return <div className="reward-preview banner" style={bannerStyle(item)} />;
  if (item.kind === "frame")
    return (
      <div className="reward-preview">
        <span className={"frame-sample frame-" + item.id} />
      </div>
    );
  if (item.kind === "asset")
    return (
      <div className="reward-preview pack">
        {item.assets?.map((asset) => (
          <span
            key={asset.name}
            className={"pack-chip " + asset.kind.toLowerCase()}
            style={{ background: asset.color }}
            title={asset.name}
          />
        ))}
      </div>
    );
  if (item.kind === "theme") {
    const theme = presets.find((preset) => preset.reward === item.id);
    if (theme)
      return (
        <div
          className="reward-preview theme"
          style={{ background: theme.colors.background }}
        >
          {(["sidebar", "cards", "primary", "accent"] as const).map((part) => (
            <span key={part} style={{ background: theme.colors[part] }} />
          ))}
        </div>
      );
  }
  return null;
}
