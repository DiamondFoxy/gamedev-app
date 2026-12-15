import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button, Card, Heading, Progress, Status } from "../../components/ui";
import {
  awardChapter,
  recordChapterAttempt,
  useRewardWallet,
} from "../rewards/service";
import { chapterRewards, courses } from "./catalog";
import { TaskPage } from "../learning/task-page";
import {
  chapterItemId,
  useStructuredItem,
} from "../learning/structured-content";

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
  const [title, concept, practice, , , difficulty, ...examples] =
    course.topics[index];
  const [language, setLanguage] = useState(0);
  const id = course.id + ":" + index;
  const [xp, gems] = chapterRewards[difficulty];
  const { item, isPending } = useStructuredItem(
    chapterItemId(course.id, index),
  );
  const heading = (
    <section className="card task-section">
      <Link to="/chapters" className="muted small">
        ← All chapters
      </Link>
      <Heading
        title={title}
        subtitle={course.title + " · Chapter " + (index + 1)}
      />
      <p>{concept}</p>
      <p className="muted small">{practice}</p>
    </section>
  );
  if (!item)
    return isPending ? (
      <div className="skeleton" aria-label="Loading chapter" />
    ) : (
      <Status error>This chapter step could not be loaded.</Status>
    );
  return (
    <TaskPage
      item={item}
      heading={heading}
      next={
        index + 1 < course.topics.length
          ? {
              to: "/chapters/" + course.id + "/" + (index + 2),
              label: "Next task",
            }
          : undefined
      }
      reportTask={`${course.title}, chapter ${index + 1}: ${title}`}
      onFail={() => recordChapterAttempt(id)}
      onPass={() => {
        const earned = awardChapter(id, xp, gems);
        return earned
          ? "Chapter complete! +" +
              earned.xp +
              " XP · +" +
              earned.gems +
              " gems"
          : "Chapter complete.";
      }}
      footer={
        <section className="card task-section chapter-code">
          <h3>Code example</h3>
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
        </section>
      }
    />
  );
}
