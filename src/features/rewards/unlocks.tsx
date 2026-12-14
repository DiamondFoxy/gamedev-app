import { Link } from "react-router-dom";
import { Card, Heading, Progress } from "../../components/ui";
import { useRewards } from "./service";

export function useEarnedUnlocks() {
  const { state, config } = useRewards();
  const level = 1 + Math.floor(state.xp / (config.rules.level_xp || 100));
  return { level, extraProject: level >= 3, soundLibrary: level >= 5 };
}

export default function Unlocks() {
  const { level, extraProject, soundLibrary } = useEarnedUnlocks();
  return (
    <div className="stack">
      <Heading
        title="Unlocks"
        subtitle={
          "Level " +
          level +
          " · Earn rewards by completing chapters and lessons."
        }
      />
      <div className="split">
        {(
          [
            ["Extra project slot", 3, extraProject],
            ["Full sound library", 5, soundLibrary],
          ] as const
        ).map(([label, goal, earned]) => (
          <Card key={label} className="stack">
            <h2>{label}</h2>
            <p>{earned ? "Unlocked" : "Unlock at level " + goal}</p>
            <Progress
              value={Math.min(100, ((level - 1) * 100) / (goal - 1))}
              label={label + " progress"}
            />
            {earned && (
              <Link className="button" to="/create">
                Open Create
              </Link>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
