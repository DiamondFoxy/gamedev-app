import { destinations as helpDestinations } from "../features/help/articles";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useCatalog } from "../features/learning/catalog";

type Destination = { label: string; to: string };
const settings = ["Display", "Appearance", "General", "Account", "About"].map(
  (tab) => ({ label: tab, to: "/settings?tab=" + tab }),
);
const menus: Record<string, Destination[]> = {
  "/chapters": [
    { label: "Chapter 1 · Your first 2D game", to: "/chapters/2d" },
    { label: "Chapter 2 · Your first 3D game", to: "/chapters/3d" },
  ],
  "/code-lab": [
    { label: "Unity", to: "/code-lab?track=unity" },
    { label: "Unreal", to: "/code-lab?track=unreal" },
    { label: "Godot", to: "/code-lab?track=godot" },
    { label: "Web Playground", to: "/code-lab?track=web" },
    { label: "My Code", to: "/my-code" },
  ],
  "/rewards": [
    { label: "Daily check-in", to: "/rewards#daily" },
    { label: "Quests", to: "/rewards#quests" },
    { label: "Achievements", to: "/rewards#achievements" },
    { label: "Gem Shop", to: "/rewards#shop" },
  ],
  "/settings": settings,
  "/help": helpDestinations.map(([label, to]) => ({ label, to })),
  "/more": [
    { label: "Code Lab", to: "/code-lab" },
    { label: "Help & Support", to: "/help" },
    { label: "Review mistakes", to: "/review" },
    { label: "Glossary", to: "/glossary" },
    { label: "Engine Connect", to: "/engine" },
    ...settings,
  ],
};
export function NavFlyout({
  to,
  label,
  children,
  mobile = false,
  className,
  onPreview,
}: {
  to: string;
  label: string;
  children: ReactNode;
  mobile?: boolean;
  className?: string;
  onPreview?: () => void;
}) {
  const catalog = useCatalog(to === "/paths");
  const destinations =
    to === "/paths"
      ? (catalog.data?.paths.map((path) => ({
          label: path.title,
          to: "/paths/" + path.id,
        })) ?? [])
      : (menus[to] ?? []);
  const root = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLAnchorElement>(null);
  const openTimer = useRef<number>(0);
  const closeTimer = useRef<number>(0);
  const suppressFocus = useRef(false);
  const longPressed = useRef(false);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 0, bottom: 0 });
  const location = useLocation();
  const locationKey = location.key;
  useEffect(() => {
    return () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
    };
  }, []);
  const currentKey = useRef(locationKey);
  useEffect(() => {
    if (currentKey.current === locationKey) return;
    currentKey.current = locationKey;
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    const frame = requestAnimationFrame(() => setOpen(false));
    return () => cancelAnimationFrame(frame);
  }, [locationKey]);
  function cancel() {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }
  function show(delay: number) {
    if (!destinations.length) return;
    cancel();
    openTimer.current = window.setTimeout(() => {
      const bounds = root.current?.getBoundingClientRect();
      if (!bounds) return;
      setPlace({
        top: Math.max(8, Math.min(bounds.top, window.innerHeight - 330)),
        left: bounds.right,
        bottom: window.innerHeight - bounds.top + 6,
      });
      setOpen(true);
    }, delay);
  }
  function close(delay = 0) {
    cancel();
    closeTimer.current = window.setTimeout(() => setOpen(false), delay);
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
      suppressFocus.current = true;
      anchor.current?.focus();
      suppressFocus.current = false;
      return;
    }
    if (
      !["ArrowDown", "ArrowUp", "ArrowRight"].includes(event.key) ||
      !destinations.length
    )
      return;
    event.preventDefault();
    const direction = event.key === "ArrowUp" ? -1 : 1;
    function move() {
      const links = [
        ...(root.current?.querySelectorAll<HTMLAnchorElement>(
          ".nav-flyout-panel a",
        ) ?? []),
      ];
      const active = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next =
        active < 0
          ? direction < 0
            ? links.length - 1
            : 0
          : (active + direction + links.length) % links.length;
      links[next]?.focus();
    }
    if (open) move();
    else {
      show(0);
      window.setTimeout(move, 40);
    }
  }
  return (
    <div
      ref={root}
      className="nav-flyout-item"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") show(150);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") close(190);
      }}
      onPointerDown={(e) => {
        if (e.pointerType === "touch") {
          longPressed.current = false;
          window.clearTimeout(openTimer.current);
          openTimer.current = window.setTimeout(() => {
            longPressed.current = true;
            show(0);
          }, 450);
        }
      }}
      onPointerUp={() => window.clearTimeout(openTimer.current)}
      onPointerCancel={() => window.clearTimeout(openTimer.current)}
      onContextMenu={(e) => {
        if (
          destinations.length &&
          ("ontouchstart" in window || longPressed.current)
        )
          e.preventDefault();
      }}
      onFocus={() => {
        if (
          !suppressFocus.current &&
          document.activeElement === anchor.current &&
          (!mobile || anchor.current?.matches(":focus-visible"))
        )
          show(0);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
      onKeyDown={keyboard}
    >
      <NavLink
        onPointerEnter={onPreview}
        onFocus={onPreview}
        ref={anchor}
        aria-label={label}
        to={to}
        end={to === "/"}
        aria-expanded={destinations.length ? open : undefined}
        className={className}
        onClick={(e) => {
          if (longPressed.current) {
            e.preventDefault();
            longPressed.current = false;
          } else close();
        }}
      >
        {children}
        {!mobile && destinations.length > 0 && (
          <ChevronRight
            size={14}
            className="nav-flyout-indicator"
            aria-hidden
          />
        )}
      </NavLink>
      {open && destinations.length > 0 && (
        <div
          className="nav-flyout-panel"
          style={
            mobile
              ? { bottom: place.bottom }
              : { top: place.top, left: place.left }
          }
          aria-label={label + " shortcuts"}
          onPointerEnter={cancel}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") close(190);
          }}
        >
          <strong>{label}</strong>
          {destinations.map((item) => (
            <Link to={item.to} key={item.to} onClick={() => close()}>
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
