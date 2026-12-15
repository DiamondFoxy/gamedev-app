import { SignInLink } from "./account/signin";
import { useCourseLock } from "./rewards/earned";
import { planName } from "./pro/plans";
import { EditorPhoto } from "./admin/editor-fields";
import { lazy, Suspense, useState, type FormEvent } from "react";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Card, Progress, Status } from "../components/ui";
import { useSession } from "./account/session";
import { useCatalog } from "./learning/catalog";
import { canRead, type Role } from "./learning/model";
import { activityKey, useGuest, useProgress } from "./learning/progress";
import { useRewards } from "./rewards/service";
import { boundaries, dateKey } from "./rewards/model";
const HomeDemo = lazy(() => import("./create/home-demo"));

export function StudioHome({
  tagline,
  role,
  hero,
  widgets,
}: {
  tagline: string;
  role: Role;
  hero: string;
  widgets: string[];
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const learner = useSession((state) => state.user);
  const { dismissed, dismiss } = useGuest();
  const { activities, last } = useProgress();
  const { data, isPending, isError } = useCatalog();
  const { state, quests } = useRewards();
  const paths = data?.paths ?? [];
  const locked = useCourseLock();
  const accessible = paths.flatMap((path) =>
    locked(path)
      ? []
      : path.lessons.filter((lesson) => canRead(role, path.pro || lesson.pro)),
  );
  const done = (lesson: string) =>
    Boolean(activities[activityKey({ lesson, kind: "complete", index: 0 })]);
  const resume =
    accessible.find((lesson) => lesson.id === last && !done(lesson.id)) ??
    accessible.find((lesson) => !done(lesson.id));
  const currentPath = paths.find((path) => path.id === resume?.path_id);
  const completed =
    currentPath?.lessons.filter((lesson) => done(lesson.id)).length ?? 0;
  const percent = currentPath?.lessons.length
    ? Math.round((100 * completed) / currentPath.lessons.length)
    : 0;
  const firstName = String(learner?.name ?? "")
    .trim()
    .split(/\s+/)[0];
  const now = new Date();
  const week = boundaries("weekly", now).start;
  const weekdays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(+week + index * 86400000);
    return {
      key: dateKey(day),
      letter: ["M", "T", "W", "T", "F", "S", "S"][index],
      label: day.toLocaleDateString(undefined, {
        weekday: "long",
        timeZone: "UTC",
      }),
    };
  });
  const featured = [...paths.slice(0, 3)].sort(
    (a, b) => Number(a.pro) - Number(b.pro),
  );
  const q = quests.filter((quest) => quest.period === "daily");

  function find(event: FormEvent) {
    event.preventDefault();
    if (search.trim())
      navigate("/paths?q=" + encodeURIComponent(search.trim()));
  }
  return (
    <>
      <div className="studio-page-top">
        <h1>Home</h1>
        <div className="studio-top-actions">
          <form className="search studio-search" onSubmit={find}>
            <Search size={16} aria-hidden />
            <input
              aria-label="Search tutorials"
              type="search"
              placeholder="Search tutorials…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </form>
          <Link
            to={learner ? "/settings?tab=Account" : "/signin"}
            className="studio-plan"
          >
            {role === "admin" ? "Admin" : planName(role) + " Plan"}
          </Link>
        </div>
      </div>
      <div className="studio-welcome">
        <h2>
          {firstName
            ? "Welcome, " + firstName + "."
            : "Welcome, game developer."}
        </h2>
        <p>Build your first game without writing code.</p>
        <p>{tagline}</p>
      </div>
      <Card className="stack">
        <h2>Try it now</h2>
        <Suspense fallback={null}>
          <HomeDemo />
        </Suspense>
        <Link className="button primary" to="/create">
          Create a game
        </Link>
      </Card>
      {isError && <Status error>Learning paths could not be loaded.</Status>}
      <div className="studio-summary">
        {!widgets.includes("continue") && (
          <Card className="studio-resume">
            <div>
              <p className="studio-overline">Continue your path</p>
              <h2>{resume?.title ?? "Build your first game"}</h2>
              {currentPath && resume && (
                <p>
                  {currentPath.title} / Lesson{" "}
                  {currentPath.lessons.indexOf(resume) + 1} of{" "}
                  {currentPath.lessons.length}
                </p>
              )}
              <p className="studio-detail">
                {currentPath?.description ??
                  "Choose a learning path and start with an exercise you can finish today."}
              </p>
              <Link
                className="button primary"
                to={resume ? "/lesson/" + resume.id : "/paths"}
              >
                {resume ? "Resume lesson" : "Browse learning paths"}{" "}
                <ArrowRight size={16} />
              </Link>
              <Progress value={percent} label="Learning path progress" />
              <p className="small">{percent}% complete</p>
            </div>
            <EditorPhoto
              target={{ scope: "branding", item: "branding", field: "hero" }}
              name="hero_banner"
              size="1200×600"
              src={hero}
            />
          </Card>
        )}
        {!widgets.includes("progress") && (
          <Card className="studio-momentum">
            <h2>Your momentum</h2>
            <div className="studio-streak">
              <strong>{state.streak}</strong>
              <span>day streak</span>
            </div>
            <p>
              {state.streak
                ? "Keep your streak going with a daily check-in."
                : "Start your streak with a daily check-in."}
            </p>
            <ol className="studio-week">
              {weekdays.map((day) => (
                <li
                  key={day.key}
                  className={
                    state.claims.includes("checkin:" + day.key) ? "earned" : ""
                  }
                  aria-label={
                    day.label +
                    (state.claims.includes("checkin:" + day.key)
                      ? ", checked in"
                      : "")
                  }
                >
                  <span aria-hidden>{day.letter}</span>
                </li>
              ))}
            </ol>
            <Link to="/rewards" className="studio-link">
              View rewards · {state.gems} gems <ArrowRight size={15} />
            </Link>
          </Card>
        )}
      </div>
      {!widgets.includes("featured") && (
        <>
          <div className="section-title studio-section">
            <h2>Your next steps</h2>
            <Link className="studio-link" to="/paths">
              Browse all learning paths <ArrowRight size={15} />
            </Link>
          </div>
          {isPending ? (
            <div className="skeleton" aria-label="Loading learning paths" />
          ) : (
            <div className="grid studio-next">
              {featured.map((path) => {
                const allowed = canRead(role, path.pro) && !locked(path);
                const count = path.lessons.filter((lesson) =>
                  done(lesson.id),
                ).length;
                return (
                  <Card className="lift" key={path.id}>
                    <p
                      className={"studio-overline " + (path.pro ? "" : "muted")}
                    >
                      {path.pro ? "Creator Tier" : "Free"} ·{" "}
                      {path.lessons.length} lessons
                    </p>
                    <h3>{path.title}</h3>
                    <p className="small">{path.description}</p>
                    <div className="studio-next-footer">
                      <span>
                        {count
                          ? count + " completed"
                          : path.lessons.reduce(
                              (total, lesson) => total + lesson.duration,
                              0,
                            ) + " min"}
                      </span>
                      <Link
                        className="studio-link"
                        to={allowed ? "/paths/" + path.id : "/pro"}
                      >
                        {allowed ? "Explore path" : "Unlock with Creator Tier"}
                        {allowed ? (
                          <ArrowRight size={15} />
                        ) : (
                          <ArrowUpRight size={15} />
                        )}
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
      <Card className="studio-tip">
        <strong className="studio-overline">Beginner tip</strong>
        <p>Hover over underlined terms in a lesson for a quick explanation.</p>
      </Card>
      {role === "guest" && !dismissed && (
        <section className="notice card row">
          <div>
            Create a free account to save progress and sync across devices.{" "}
            <SignInLink className="text-link">Create account</SignInLink>
          </div>
          <Button
            variant="quiet"
            aria-label="Dismiss account banner"
            onClick={dismiss}
          >
            Dismiss
          </Button>
        </section>
      )}
      {!widgets.includes("quests") && q.length > 0 && (
        <Card className="dashboard-stats">
          <div className="row">
            <h2>Today’s quests</h2>
            <Link className="studio-link" to="/rewards">
              View rewards <ArrowRight size={15} />
            </Link>
          </div>
          {q.map((quest) => (
            <div key={quest.id}>
              <p>
                {quest.title} ({quest.progress}/{quest.target})
              </p>
              <Progress
                value={(100 * quest.progress) / quest.target}
                label={quest.title}
              />
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
