import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { create } from "zustand";
import { Button, Card } from "../../components/ui";
const stops = [
  [
    "/",
    "Home",
    "Check your progress and return to the lesson you last opened.",
  ],
  [
    "/paths",
    "Learning Paths",
    "Pick a path by engine or browse Free beginner lessons.",
  ],
  ["/glossary", "Glossary", "Look up game-development terms while you learn."],
  [
    "/code-lab",
    "Code Lab",
    "Choose a track, edit an exercise, and run its checks.",
  ],
  [
    "/rewards",
    "Rewards",
    "Claim a check-in, finish quests, and spend your gems.",
  ],
  ["/settings", "Settings", "Manage themes, accounts, and backups here."],
  [
    "/help",
    "Help & Support",
    "Find an answer, save a support ticket, or replay this tour.",
  ],
] as const;
export const useTour = create<{
  step: number | null;
  set: (step: number | null) => void;
}>((set) => ({ step: null, set: (step) => set({ step }) }));
export function HelpTour() {
  const { step, set } = useTour();
  const navigate = useNavigate();
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  }>();
  const stop = step === null ? undefined : stops[step];
  useEffect(() => {
    if (!stop) return;
    navigate(stop[0]);
    const delay = window.setTimeout(() => {
      const heading =
        document.querySelector("main h1") ?? document.querySelector("main");
      if (!heading) return;
      const { top, left, width, height } = heading.getBoundingClientRect();
      setPosition({
        top: Math.max(0, top - 6),
        left: Math.max(0, left - 6),
        width: width + 12,
        height: height + 12,
      });
    }, 180);
    const cancel = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPosition(undefined);
        set(null);
        navigate("/help");
      }
    };
    window.addEventListener("keydown", cancel);
    return () => {
      window.clearTimeout(delay);
      window.removeEventListener("keydown", cancel);
    };
  }, [stop, navigate, set]);
  if (step === null || !stop) return null;
  function end() {
    setPosition(undefined);
    set(null);
    navigate("/help");
  }
  return (
    <>
      {position && (
        <div className="help-tour-highlight" aria-hidden style={position} />
      )}
      <aside className="help-tour" aria-label="Guided tour">
        <Card className="stack">
          <p className="small">
            Step {step + 1} of {stops.length}
          </p>
          <h2>{stop[1]}</h2>
          <p>{stop[2]}</p>
          <div className="actions">
            <Button
              disabled={step === 0}
              onClick={() => {
                setPosition(undefined);
                set(step - 1);
              }}
            >
              Back
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (step + 1 === stops.length) end();
                else {
                  setPosition(undefined);
                  set(step + 1);
                }
              }}
            >
              {step + 1 === stops.length ? "Finish" : "Next"}
            </Button>
            <Button onClick={end}>Exit tour</Button>
          </div>
        </Card>
      </aside>
    </>
  );
}
