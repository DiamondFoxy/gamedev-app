import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button, Card, Heading, Progress, Status } from "../../components/ui";
import {
  awardChapter,
  recordChapterAttempt,
  useRewardWallet,
} from "../rewards/service";
import { chapterRewards, courses } from "./catalog";
import { CollisionQuestions } from "./chapter-questions";
import {
  colliderGuide,
  colliderBrief,
  EngineInstructions,
  TaskBrief,
} from "../learning/engine-instructions";

const languages = ["Python", "C++", "C#"] as const;

export default function Chapters() {
  const { course: selected, chapter } = useParams();
  const wallet = useRewardWallet();
  const course = courses.find((item) => item.id === selected);
  const index = Number(chapter) - 1;
  const topic =
    course && Number.isInteger(index) ? course.topics[index] : undefined;
  if (course && topic)
    return <Chapter key={course.id + chapter} course={course} index={index} />;
  return (
    <div className="stack">
      <Heading
        title="Chapters"
        subtitle="Learn the building blocks of 2D and 3D games in order."
      />
      <div className="split">
        {courses.map((item) => {
          const completed = item.topics.filter((_, step) =>
            wallet.claims.includes("chapter:" + item.id + ":" + step),
          ).length;
          return (
            <Card className="stack" key={item.id}>
              <h2>{item.title}</h2>
              <Progress
                value={(completed * 100) / item.topics.length}
                label={item.title + " progress"}
              />
              <p>
                {completed} of {item.topics.length} knowledge checks complete
              </p>
              <ol>
                {item.topics.map(([title, , , , , difficulty], step) => (
                  <li key={title}>
                    <Link to={"/chapters/" + item.id + "/" + (step + 1)}>
                      {title}
                    </Link>{" "}
                    · {difficulty}
                  </li>
                ))}
              </ol>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
function Chapter({
  course,
  index,
}: {
  course: (typeof courses)[number];
  index: number;
}) {
  const [
    title,
    concept,
    practice,
    correct,
    distractor,
    difficulty,
    ...examples
  ] = course.topics[index];
  const [language, setLanguage] = useState(0);
  const [choice, setChoice] = useState("");
  const [message, setMessage] = useState("");
  const id = course.id + ":" + index;
  const completed = useRewardWallet().claims.includes("chapter:" + id);
  const [xp, gems] = chapterRewards[difficulty];
  const collisionGuides =
    course.id === "2d" && title === "Collisions"
      ? colliderGuide("collider")
      : undefined;
  function answer(passed: boolean) {
    if (!passed) {
      recordChapterAttempt(id);
      setMessage("Try again. Review the explanation above.");
      return;
    }
    const earned = awardChapter(id, xp, gems);
    if (earned)
      setMessage(
        "Chapter complete! +" + earned.xp + " XP · +" + earned.gems + " gems",
      );
  }
  return (
    <div className={collisionGuides ? "instruction-layout" : "stack"}>
      {collisionGuides && (
        <nav
          className="card stack instruction-index"
          aria-label="Task sections"
        >
          {["What", "Where", "How", "Questions"].map((label) => (
            <Button
              variant="quiet"
              key={label}
              onClick={() => {
                const heading = document.getElementById(
                  "collision-task-" + label.toLowerCase(),
                );
                const details = heading?.closest("details");
                if (details) details.open = true;
                heading?.focus({ preventScroll: true });
                heading?.scrollIntoView({ block: "start" });
              }}
            >
              {label}
            </Button>
          ))}
          <small>
            {completed ? "Chapter complete" : "Chapter in progress"}
          </small>
        </nav>
      )}
      <div className="stack">
        <Link to="/chapters">All chapters</Link>
        <Heading
          title={title}
          subtitle={course.title + " · Chapter " + (index + 1)}
        />
        <Card className="stack">
          <h2>Concept</h2>
          <p>{concept}</p>
          <p>
            {difficulty} · +{xp} XP · +{gems} gems
          </p>
        </Card>
        <Card className="stack">
          <h2>Visual practice</h2>
          <p>{practice}</p>
          {collisionGuides && (
            <>
              <TaskBrief
                brief={colliderBrief.chapter}
                id="collision-task-what"
              />
              <EngineInstructions
                guides={collisionGuides}
                task={`chapter:${id}`}
                anchorPrefix="collision-task"
              />
            </>
          )}
          {course.id === "2d" ? (
            <Link className="button" to="/create">
              Open Create
            </Link>
          ) : (
            <p>
              Plan the scene on paper or practise in a 3D engine with{" "}
              <Link to="/engine">Engine Connect</Link>.
            </p>
          )}
          <h2>Code example</h2>
          <div className="bar">
            {languages.map((name, i) => (
              <Button
                key={name}
                aria-pressed={language === i}
                onClick={() => setLanguage(i)}
              >
                {name}
              </Button>
            ))}
          </div>
          <pre>
            <code>{examples[language]}</code>
          </pre>
        </Card>
        <Card className="stack">
          {collisionGuides ? (
            <CollisionQuestions
              task={`chapter:${id}`}
              guides={collisionGuides}
              completed={completed}
              onResult={answer}
            />
          ) : (
            <>
              <h2>Knowledge check</h2>
              <fieldset className="stack" disabled={completed}>
                <legend>Which choice matches this concept?</legend>
                {(index % 2
                  ? [correct, distractor]
                  : [distractor, correct]
                ).map((item) => (
                  <label key={item} className="bar">
                    <input
                      type="radio"
                      name={"chapter-" + id}
                      checked={choice === item}
                      onChange={() => setChoice(item)}
                    />
                    {item}
                  </label>
                ))}
              </fieldset>
              <Button
                disabled={completed || !choice}
                onClick={() => answer(choice === correct)}
              >
                Check answer
              </Button>
            </>
          )}
          {(message || completed) && (
            <Status>{message || "Chapter complete."}</Status>
          )}
          {index + 1 < course.topics.length && (
            <Link to={"/chapters/" + course.id + "/" + (index + 2)}>
              Next chapter
            </Link>
          )}
          <Link
            to={
              "/help/bug?task=" +
              encodeURIComponent(
                `${course.title}, chapter ${index + 1}: ${title}`,
              )
            }
          >
            Report a mistake in this task
          </Link>
        </Card>
      </div>
    </div>
  );
}
