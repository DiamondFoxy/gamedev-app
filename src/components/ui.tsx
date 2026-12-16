import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Image, Lock } from "lucide-react";
import { cva } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
import { fallbackToWeb, localPicture } from "../lib/picture";
const button = cva("button", {
  variants: {
    variant: { primary: "primary", secondary: "secondary", quiet: "quiet" },
  },
  defaultVariants: { variant: "secondary" },
});
export function Button({
  variant,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet";
}) {
  return (
    <button className={twMerge(button({ variant }), className)} {...props} />
  );
}
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={"card " + className}>{children}</section>;
}
export function Badge({ pro }: { pro: boolean }) {
  return (
    <span className={pro ? "badge pro" : "badge free"}>
      {pro ? "Creator Tier" : "FREE"}
    </span>
  );
}
export function Slot({
  name,
  size,
  src,
  alt,
}: {
  name: string;
  size: string;
  src?: string;
  alt?: string;
}) {
  return src ? (
    <img
      className="slot image"
      loading={
        ["hero_banner", "logo", "user_avatar"].includes(name) ? "eager" : "lazy"
      }
      decoding="async"
      src={localPicture(src)}
      onError={fallbackToWeb(src)}
      alt={
        alt ??
        {
          logo: "GameSprout logo",
          hero_banner: "A teal game character on platforms with gold coins",
          user_avatar: "Learner avatar",
        }[name] ??
        name.replaceAll("_", " ")
      }
    />
  ) : (
    <div className="slot">
      <Image size={22} aria-hidden />
      <span>
        {name} · {size}
      </span>
    </div>
  );
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}
export function Locked({
  children = "Unlock with Creator Tier",
}: {
  children?: ReactNode;
}) {
  return (
    <>
      <Lock size={15} aria-hidden /> {children}
    </>
  );
}
export function Status({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <p
      role={error ? "alert" : "status"}
      className={error ? "status error" : "status"}
    >
      {children}
    </p>
  );
}
export function Progress({ value, label }: { value: number; label: string }) {
  return <progress value={Math.min(100, value)} max={100} aria-label={label} />;
}
