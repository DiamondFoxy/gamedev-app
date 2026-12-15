import { InstructionHighlight } from "./features/create/instructions";
import { useEngineBridge } from "./features/engine/bridge";
import { hasFeature, planName } from "./features/pro/plans";
import { useEntitlementRole } from "./features/pro/entitlement";
import { GlobalSearch } from "./features/global-search";
import { LifeBuoy } from "lucide-react";

import { HelpTour } from "./features/help/tour";
import { FirstGuide } from "./features/help/first-guide";
import { deviceStorage } from "./lib/device-storage";
import { useThemeRuntime } from "./features/settings/theme-runtime";
import { useGuest } from "./features/learning/progress";
import { UpdateBanner } from "./features/settings/updates";
import {
  Notifications,
  useSystemUpdateNotice,
} from "./features/rewards/notifications";
import {
  InlineEditor,
  InlineText,
  useDraftValue,
} from "./features/admin/inline";
import { EditorPhoto } from "./features/admin/editor-fields";

import { NavFlyout } from "./components/nav-flyout";

import { Mistakes } from "./features/knowledge/screen";
import { PasswordForm, Profile } from "./features/account/profile";
import { StudioHome } from "./features/studio-home";
import { defaults } from "./lib/preferences";
import { customStyle } from "./features/account/avatar-picker";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Maximize, Minus, X } from "lucide-react";
import { EngineConnect } from "./features/engine/screen";

import { desktop } from "./features/settings/window";
import { useCatalog } from "./features/learning/catalog";

import { Pricing } from "./features/pro/screen";
import { Rewards } from "./features/rewards/screen";
import { useRewardWallet } from "./features/rewards/service";
import { useGrantEarned, useOwnedRewards } from "./features/rewards/earned";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  BookOpen,
  Compass,
  Cpu,
  Code,
  Crown,
  Flame,
  Gem,
  Gamepad2,
  Gift,
  Home,
  Menu,
  Moon,
  Settings,
  Shield,
  Sun,
  UserRound,
} from "lucide-react";
import { MotionConfig } from "framer-motion";
import { Button, Card, Heading, Slot, Status } from "./components/ui";
import { usePreferences } from "./lib/preferences";
import { HomeScreen } from "./features/home";
import {
  Paths,
  PathDetail,
  LessonPage,
  Glossary,
} from "./features/learning/screens";
import { SignIn } from "./features/account/signin";
import { auth } from "./features/account/provider";
import {
  authNotice,
  safeRoute,
  signInPath,
  useRole,
  useSession,
} from "./features/account/session";
import {
  localSettings,
  useAppSettings,
} from "./features/account/settings-data";
import type { Role } from "./features/learning/model";
const loadLab = () => import("./features/lab/screen");
const loadCreate = () => import("./features/create/screen");
const loadChapters = () => import("./features/chapters/screen");
const Chapters = lazy(loadChapters);
const Unlocks = lazy(() => import("./features/rewards/unlocks"));
const VisualTutorials = lazy(() => import("./features/create/tutorials"));
const StudyPanel = lazy(() =>
  import("./features/create/study").then(({ StudyPanel }) => ({
    default: StudyPanel,
  })),
);
const StudyResults = lazy(() =>
  import("./features/create/study").then(({ StudyResults }) => ({
    default: StudyResults,
  })),
);
const CreateScreen = lazy(() =>
  loadCreate().then(({ CreateScreen }) => ({ default: CreateScreen })),
);
const CommunityStore = lazy(() =>
  loadCreate().then(({ CommunityStore }) => ({ default: CommunityStore })),
);
const loadAdmin = () => import("./features/admin/local-screen");
const loadSettings = () => import("./features/settings/screen");
const loadHelp = () => import("./features/help/screen");
const CodeLab = lazy(() =>
  loadLab().then(({ CodeLab }) => ({ default: CodeLab })),
);
const MyCode = lazy(() =>
  loadLab().then(({ MyCode }) => ({ default: MyCode })),
);
const LocalAdmin = lazy(() =>
  loadAdmin().then(({ LocalAdmin }) => ({ default: LocalAdmin })),
);
const SettingsScreen = lazy(() =>
  loadSettings().then(({ SettingsScreen }) => ({ default: SettingsScreen })),
);
const HelpScreen = lazy(() =>
  loadHelp().then(({ HelpScreen }) => ({ default: HelpScreen })),
);
const preloads: Record<string, () => Promise<unknown>> = {
  "/create": loadCreate,
  "/chapters": loadChapters,
  "/code-lab": loadLab,
  "/admin": loadAdmin,
  "/settings": loadSettings,
  "/help": loadHelp,
};
function preload(route: string) {
  void preloads[route]?.().catch(console.warn);
}
const links = [
  ["/", "Home", Home, "Your progress and next lesson"],
  ["/create", "Create", Code, "Build a game with visual scripting"],
  ["/paths", "Tutorials", Compass, "Browse courses and lessons"],
  ["/chapters", "Chapters", BookOpen, "Build your first 2D or 3D game"],
  ["/glossary", "Glossary", BookOpen, "Look up game development terms"],
  ["/engine", "Engine Connect", Cpu, "Find your installed editors"],
  ["/rewards", "Rewards", Gift, "Claim rewards and spend gems"],
  ["/unlocks", "Unlocks", Gem, "See the features earned through learning"],
  ["/pro", "Creator Tier", Crown, "View plans and Creator Tier features"],
  ["/settings", "Settings", Settings, "Display, appearance, and account"],
  ["/code-lab", "Code Lab", Code, "Write and test game scripts"],
  ["/help", "Help & Support", LifeBuoy, "Find advice and report problems"],
  ["/admin", "Admin", Shield, "Manage content and learners"],
] as const;
export function App() {
  useSystemUpdateNotice();
  const owner = useSession((s) => s.user?.id);
  const role = useRole();
  const [editingOwner, setEditingOwner] = useState<string>();
  const editing = Boolean(owner && editingOwner === owner && role === "admin");
  const adminPage = useLocation().pathname === "/admin" && role === "admin";
  const app = (
    <AppShell
      canEdit={role === "admin" && Boolean(owner)}
      editing={editing}
      toggleEdit={() => setEditingOwner(editing ? undefined : owner)}
    />
  );
  return (
    <InlineEditor
      owner={role === "admin" ? owner : undefined}
      active={editing || adminPage}
      showToolbar={editing && !adminPage}
    >
      {app}
    </InlineEditor>
  );
}
function AppShell({
  canEdit,
  editing,
  toggleEdit,
}: {
  canEdit: boolean;
  editing: boolean;
  toggleEdit: () => void;
}) {
  const { preferences, set } = usePreferences();
  const user = useSession((state) => state.user);
  const ready = useSession((state) => state.status !== "loading");
  const notice = useSession((state) => state.notice);
  const recovery = Boolean(user?.must_change);
  const owner = user?.id;
  const role = useRole();
  useEngineBridge();

  const settings = useAppSettings().data ?? localSettings;
  const name = useDraftValue(
    { scope: "branding", item: "branding", field: "name" },
    settings.branding.name,
  );
  const hero = useDraftValue(
    { scope: "branding", item: "branding", field: "hero" },
    settings.branding.hero,
  );
  const navigation =
    useDraftValue(
      { scope: "app", item: "app", field: "navigation" },
      settings.app.navigation,
    ) ?? [];
  const wallet = useRewardWallet();
  const { owned } = useOwnedRewards();
  useGrantEarned();
  const [preview, setPreview] = useState<Role | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const location = useLocation();
  const [studyEnabled, setStudyEnabled] = useState(
    () => new URLSearchParams(window.location.search).get("test") === "1",
  );
  useEffect(() => {
    if (new URLSearchParams(location.search).get("test") === "1")
      setStudyEnabled(true);
  }, [location.search]);
  const navigate = useNavigate();
  const previousOwner = useRef(owner);
  const lessonRoute = /^\/lesson\/([^/]+)$/.exec(location.pathname);
  const { data: catalog } = useCatalog(Boolean(lessonRoute));
  const lesson = catalog.lessons.find(({ id }) => id === lessonRoute?.[1]);
  const requiresAccount =
    /^\/(admin|profile)(\/|$)/.test(location.pathname) ||
    Boolean(
      lesson &&
      (lesson.pro ||
        catalog.paths.find(({ id }) => lesson.path_id === id)?.pro),
    );
  useEffect(() => {
    if (previousOwner.current && !owner && requiresAccount)
      navigate("/", { replace: true });
    previousOwner.current = owner;
  }, [owner, requiresAccount, navigate]);
  useEffect(() => {
    const help = (event: KeyboardEvent) => {
      if (event.key === "F1") {
        event.preventDefault();
        navigate("/help");
      }
    };
    window.addEventListener("keydown", help);
    return () => window.removeEventListener("keydown", help);
  }, [navigate]);
  const resumeLesson = useGuest((state) => state.last);
  const progressReady = useGuest((state) => state.hydrated);
  useEffect(() => {
    if (owner && !recovery && location.pathname !== "/signin")
      void deviceStorage.setItem(
        "last-route",
        location.pathname + location.search + location.hash,
      );
  }, [owner, recovery, location.pathname, location.search, location.hash]);
  useEffect(() => {
    if (
      !ready ||
      !progressReady ||
      sessionStorage.getItem("learning-visit-started")
    )
      return;
    sessionStorage.setItem("learning-visit-started", "1");
    if (location.pathname === "/" && resumeLesson && !recovery)
      navigate("/lesson/" + encodeURIComponent(resumeLesson), {
        replace: true,
      });
  }, [
    location.pathname,
    navigate,
    resumeLesson,
    progressReady,
    ready,
    recovery,
  ]);
  const more = [
    "/more",
    "/settings",
    "/admin",
    "/glossary",
    "/engine",
    "/signin",
  ].includes(location.pathname);
  const canPreview = role === "admin";
  const visualRole = useEntitlementRole(
    canPreview ? (preview ?? "admin") : undefined,
  );
  const paid = hasFeature(visualRole, "appearance");
  const signInOpen = location.pathname === "/signin";
  const backgroundRoute = safeRoute(
    new URLSearchParams(location.search).get("returnTo"),
  );
  const studio =
    preferences.theme === "studio" && !preferences.appearance?.selected;
  const rewardsStyle = Object.keys(owned).some(
    (key) => ["retro", "neon"].includes(key) && owned[key] > 0,
  );
  const accent =
    (paid || rewardsStyle) && preferences.accent !== defaults.accent
      ? preferences.accent
      : studio
        ? "#b8ed68"
        : defaults.accent;
  const linksForUser = paid
    ? [...links].sort((a, b) => {
        const order = [
          ...preferences.pinned,
          ...preferences.sidebar,
          ...links.map((item) => item[1]),
        ];
        return order.indexOf(a[1]) - order.indexOf(b[1]);
      })
    : links;
  const personalOrder = paid ? (preferences.appearance?.order ?? []) : [];
  const navOrder = [
    ...personalOrder.flatMap((label) =>
      links.filter((item) => item[1] === label).map((item) => item[0]),
    ),
    "/",
    ...navigation.map((item) => item.route),
    ...linksForUser.map(([path]) => path),
  ];
  const visibleLinks = [...linksForUser]
    .filter(
      ([path]) =>
        (path !== "/admin" || role === "admin") &&
        (!paid ||
          !preferences.appearance?.hidden.includes(
            links.find((item) => item[0] === path)?.[1] ?? "",
          )) &&
        !navigation.some((item) => item.route === path && item.hidden),
    )
    .sort(([a], [b]) => navOrder.indexOf(a) - navOrder.indexOf(b));
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme =
      preferences.theme === "midnight" && !paid && !rewardsStyle
        ? "dark"
        : preferences.theme;
    root.dataset.density = paid ? preferences.density : "comfortable";
    root.dataset.codeTheme = paid ? preferences.codeTheme : "dark";
    root.style.setProperty(
      "--body-size",
      (paid ? preferences.fontSize : 16) + "px",
    );
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--on-accent", accentText(accent));
    if (paid && preferences.surface)
      root.style.setProperty("--card", preferences.surface);
    else root.style.removeProperty("--card");
    root.dataset.frame =
      paid || preferences.frame === "custom" || owned[preferences.frame] > 0
        ? preferences.frame
        : "none";
    const custom = { ...defaults.customFrame, ...preferences.customFrame };
    for (const [name, value] of Object.entries(customStyle(custom)))
      root.style.setProperty(name, String(value));
    root.style.setProperty("--scale-factor", String(preferences.scale / 100));
    root.style.fontSize = preferences.scale + "%";
  }, [preferences, paid, rewardsStyle, owned, accent]);
  const appearance = useThemeRuntime(
    preferences,
    paid,
    owned,
    settings.app.defaultTheme,
  );
  useEffect(() => {
    document.title = settings.branding.name;
    if (desktop)
      void getCurrentWindow()
        .setTitle(settings.branding.name)
        .catch(() => undefined);
    let icon = document.querySelector<HTMLLinkElement>("link[rel=icon]");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.append(icon);
    }
    icon.href =
      settings.branding.icon || import.meta.env.BASE_URL + "icon-192.png";
  }, [settings.branding]);
  useEffect(() => {
    const change = () => setOnline(navigator.onLine);
    window.addEventListener("online", change);
    window.addEventListener("offline", change);
    return () => {
      window.removeEventListener("online", change);
      window.removeEventListener("offline", change);
    };
  }, []);
  return (
    <MotionConfig
      reducedMotion={paid && appearance.motion !== "full" ? "always" : "user"}
    >
      <a
        className="skip"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Skip to content
      </a>
      {notice && (
        <div className="auth-notice" role="status">
          {notice}
        </div>
      )}
      <InstructionHighlight />
      <FirstGuide
        name={name}
        image={settings.branding.guideImage || settings.branding.hero}
        english={settings.branding.guideEn}
        arabicCopy={settings.branding.guideAr}
      />
      <HelpTour configured={settings.app.guideTour} />
      <header
        className={desktop ? "titlebar native-title" : "titlebar"}
        data-tauri-drag-region={desktop ? "" : undefined}
      >
        <Link to="/" className="brand">
          <EditorPhoto
            target={{ scope: "branding", item: "branding", field: "logo" }}
            name="logo"
            size="240×60"
            src={settings.branding.logo}
          />
          {name}
        </Link>
        {canPreview && (
          <div className="view-as bar small" aria-label="Preview role">
            <span className="muted">View as:</span>
            {(["free", "plus", "pro", "admin"] as const).map((value) => (
              <Button
                key={value}
                aria-pressed={visualRole === value}
                onClick={() => setPreview(value)}
              >
                {planName(value)}
              </Button>
            ))}
          </div>
        )}
        <div className="bar">
          <GlobalSearch />
          {canEdit && (
            <Button variant="quiet" aria-pressed={editing} onClick={toggleEdit}>
              Edit mode
            </Button>
          )}

          <Notifications />
          <UpdateBanner
            compact
            minimum={settings.app.minimumVersion}
            android={settings.app.androidRelease}
          />
          {user ? (
            <span className="account-entry">
              <Link
                className="button quiet account-avatar"
                to="/settings?tab=Account"
                aria-label="Open Settings → Account"
                title="Settings → Account"
              >
                {user.avatar ? (
                  <img className="local-avatar" src={user.avatar} alt="" />
                ) : (
                  <UserRound size={16} />
                )}
              </Link>
              <details className="account-menu">
                <summary
                  className="button quiet"
                  aria-label={user.name + " account"}
                >
                  <span>{user.name}</span>
                </summary>
                <div
                  className="account-dropdown card stack"
                  onClick={(event) => {
                    event.currentTarget
                      .closest("details")
                      ?.removeAttribute("open");
                  }}
                >
                  <span
                    className={role === "free" ? "badge free" : "badge pro"}
                  >
                    {planName(role)}
                  </span>
                  {preferences.badge && owned.pixel > 0 && (
                    <span className="tag">{preferences.badge}</span>
                  )}
                  <Link className="button" to="/settings?tab=Account">
                    Settings
                  </Link>
                  <Link className="button" to="/settings?tab=Account">
                    Profile
                  </Link>
                  <Link
                    className="button"
                    to={signInPath(
                      location.pathname + location.search + location.hash,
                      true,
                    )}
                  >
                    Switch account
                  </Link>
                  {user.role === "admin" &&
                    (user.admin_mode ? (
                      <Button
                        onClick={() =>
                          void auth
                            .userMode()
                            .catch((error) => authNotice(error.message))
                        }
                      >
                        Switch to User mode
                      </Button>
                    ) : (
                      <Link
                        className="button"
                        to={
                          signInPath(
                            location.pathname === "/"
                              ? "/admin"
                              : location.pathname +
                                  location.search +
                                  location.hash,
                          ) + "&adminMode=1"
                        }
                      >
                        Switch to Admin mode
                      </Link>
                    ))}
                  <Button
                    onClick={() =>
                      void auth
                        .signOut()
                        .catch((error) => authNotice(error.message))
                    }
                  >
                    Sign out
                  </Button>
                </div>
              </details>
            </span>
          ) : (
            <Link
              className="button quiet guest-entry"
              to={signInPath(
                location.pathname + location.search + location.hash,
              )}
            >
              Sign in
            </Link>
          )}
          <Button
            variant="quiet"
            aria-label="Toggle theme"
            onClick={() =>
              set({
                theme: preferences.theme === "light" ? defaults.theme : "light",
              })
            }
          >
            {preferences.theme === "light" ? (
              <Moon size={17} />
            ) : (
              <Sun size={17} />
            )}
          </Button>
          {desktop && (
            <>
              <Button
                variant="quiet"
                aria-label="Minimize"
                onClick={() => void getCurrentWindow().minimize()}
              >
                <Minus size={15} />
              </Button>
              <Button
                variant="quiet"
                aria-label="Maximize or restore"
                onClick={() => void getCurrentWindow().toggleMaximize()}
              >
                <Maximize size={13} />
              </Button>
              <Button
                variant="quiet"
                aria-label="Close"
                onClick={() => void getCurrentWindow().close()}
              >
                <X size={15} />
              </Button>
            </>
          )}
        </div>
      </header>
      <div className="shell">
        <aside className="sidebar">
          {studio && (
            <>
              <Link className="studio-sidebar-brand" to="/">
                <span className="studio-brand-mark">
                  {settings.branding.logo ? (
                    <Slot
                      name="logo"
                      size="240×60"
                      src={settings.branding.logo}
                    />
                  ) : (
                    <Gamepad2 size={22} />
                  )}
                </span>
                {name}
              </Link>
              {editing && (
                <InlineText
                  target={{
                    scope: "branding",
                    item: "branding",
                    field: "name",
                  }}
                  value={settings.branding.name}
                />
              )}
              <p className="studio-nav-label">Workspace</p>
            </>
          )}
          <nav aria-label="Main navigation">
            {visibleLinks.map(([path, label, Icon, description]) => (
              <NavFlyout
                to={path}
                label={label}
                key={path}
                onPreview={() => preload(path)}
              >
                <Icon size={17} />
                {label}
                <span className="nav-preview">{description}</span>
              </NavFlyout>
            ))}
          </nav>
          {studio && (
            <>
              <div className="studio-sidebar-spacer" />
              {!paid && (
                <Card className="studio-sidebar-pro">
                  <h3>Unlock every learning path</h3>
                  <p>Advanced projects, videos, and certificates.</p>
                  <Link className="button primary" to="/pro">
                    Explore Creator Tier
                  </Link>
                </Card>
              )}
            </>
          )}
          <Link className="balance" to="/rewards">
            <span className="bar">
              <Gem size={15} /> {wallet.gems} Gems
            </span>
            <span className="bar muted">
              <Flame size={14} /> {wallet.streak}d
            </span>
          </Link>
        </aside>
        <main
          id="main-content"
          tabIndex={-1}
          className={studyEnabled ? "study-workspace" : undefined}
        >
          {studyEnabled && (
            <Suspense fallback={null}>
              <StudyPanel />
            </Suspense>
          )}
          <div className="study-workspace-content">
            {editing && (
              <div className="bar">
                <span>App name</span>
                <InlineText
                  target={{
                    scope: "branding",
                    item: "branding",
                    field: "name",
                  }}
                  value={settings.branding.name}
                />
              </div>
            )}
            <div className="mobile-global-search">
              <GlobalSearch mobile />
              <Notifications />
              <UpdateBanner
                compact
                minimum={settings.app.minimumVersion}
                android={settings.app.androidRelease}
              />
            </div>
            {!online && (
              <Status>Offline. Progress is saved on this device.</Status>
            )}
            {settings.app.announcement && (
              <Status>{settings.app.announcement}</Status>
            )}
            <UpdateBanner
              minimum={settings.app.minimumVersion}
              android={settings.app.androidRelease}
            />
            {!ready ? (
              <div
                className="skeleton"
                role="status"
                aria-label="Opening your workspace"
              />
            ) : recovery && user ? (
              <div className="form-panel">
                <PasswordForm recovery />
              </div>
            ) : settings.app.maintenance &&
              role !== "admin" &&
              location.pathname !== "/signin" ? (
              <Heading title="Maintenance" subtitle="Check back soon." />
            ) : role !== "admin" &&
              navigation.some(
                (feature) =>
                  feature.hidden &&
                  (location.pathname === feature.route ||
                    location.pathname.startsWith(feature.route + "/")),
              ) ? (
              <Heading title="Feature unavailable" />
            ) : (
              <Suspense
                fallback={
                  <p role="status" className="muted">
                    Loading section…
                  </p>
                }
              >
                <Routes location={signInOpen ? backgroundRoute : undefined}>
                  <Route
                    index
                    element={
                      studio ? (
                        <StudioHome
                          tagline={settings.branding.tagline}
                          role={visualRole}
                          hero={hero}
                          widgets={paid ? preferences.widgets : []}
                        />
                      ) : (
                        <HomeScreen
                          name={name}
                          tagline={settings.branding.tagline}
                          hero={hero}
                          role={visualRole}
                          widgets={paid ? preferences.widgets : []}
                          gems={wallet.gems}
                          streak={wallet.streak}
                        />
                      )
                    }
                  />
                  <Route
                    path="/create"
                    element={
                      <CreateScreen
                        paid={hasFeature(visualRole, "unlimitedProjects")}
                      />
                    }
                  />
                  <Route path="/create/store" element={<CommunityStore />} />
                  <Route
                    path="/create/tutorials"
                    element={<VisualTutorials />}
                  />
                  <Route
                    path="/admin/user-testing"
                    element={<StudyResults />}
                  />
                  <Route
                    path="/paths"
                    element={<Paths key={location.search} role={visualRole} />}
                  />
                  <Route
                    path="/paths/:id"
                    element={<PathDetail role={visualRole} />}
                  />
                  <Route
                    path="/lesson/:id"
                    element={<LessonPage role={visualRole} />}
                  />
                  <Route path="/glossary/:id?" element={<Glossary />} />
                  <Route
                    path="/chapters/:course?/:chapter?"
                    element={<Chapters />}
                  />
                  <Route path="/help/*" element={<HelpScreen />} />
                  <Route
                    path="/code-lab"
                    element={<CodeLab role={visualRole} />}
                  />
                  <Route path="/my-code" element={<MyCode />} />
                  <Route path="/review" element={<Mistakes />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route
                    path="/more"
                    element={
                      <>
                        <Heading title="More" />
                        <Card className="stack">
                          {visibleLinks
                            .filter(
                              ([path]) => path !== "/" && path !== "/paths",
                            )
                            .map(([path, label, Icon]) => (
                              <Link key={path} to={path} className="button">
                                <Icon size={16} />
                                {label}
                              </Link>
                            ))}
                          <Link
                            className="button"
                            to={
                              user
                                ? "/settings?tab=Account"
                                : signInPath(
                                    location.pathname +
                                      location.search +
                                      location.hash,
                                  )
                            }
                          >
                            {user ? "Account" : "Sign in"}
                          </Link>
                        </Card>
                      </>
                    }
                  />
                  <Route path="/rewards" element={<Rewards />} />
                  <Route path="/unlocks" element={<Unlocks />} />
                  <Route path="/pro" element={<Pricing role={visualRole} />} />
                  <Route
                    path="/engine"
                    element={<EngineConnect role={visualRole} />}
                  />
                  <Route
                    path="/settings"
                    element={<SettingsScreen role={visualRole} />}
                  />
                  <Route
                    path="/admin"
                    element={
                      <>
                        <LocalAdmin
                          role={role}
                          configured={settings.app.navigation}
                        />
                      </>
                    }
                  />
                  <Route
                    path="*"
                    element={<Heading title="Page not found" />}
                  />
                </Routes>
                {signInOpen && <SignIn />}
              </Suspense>
            )}
          </div>
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {[
          links[0],
          links[2],
          links[5],
          links[6],
          ["/more", "More", Menu] as const,
        ]
          .filter(
            ([path]) =>
              !navigation.some((item) => item.route === path && item.hidden),
          )
          .map(([path, label, Icon]) => (
            <NavFlyout
              mobile
              label={label}
              key={path}
              to={path}
              className={path === "/more" && more ? "active" : undefined}
            >
              <Icon size={20} />
              {label === "Tutorials" ? "Paths" : label}
            </NavFlyout>
          ))}
      </nav>
    </MotionConfig>
  );
}

function accentText(hex: string) {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map((value) => parseInt(value, 16) / 255) ?? [0, 0, 0];
  const linear = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] > 0.179
    ? "#12121c"
    : "#fff";
}
