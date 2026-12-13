import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Slot } from "../../components/ui";
import { useSession } from "../account/session";
import { SocialButtons } from "../account/social-buttons";
import { useTour } from "./tour";
import copy from "./guide.strings.json";

export const guideKey = "gamedev:first-guide:v1";
export const replayGuide = () =>
  window.dispatchEvent(new Event("gamedev:replay-guide"));

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

type GuideCopy = typeof copy.en;
function configuredCopy(value: unknown, fallback: GuideCopy): GuideCopy {
  if (!value || typeof value !== "object") return fallback;
  const entries = Object.entries(fallback).map(([key, example]) => {
    const candidate = (value as Record<string, unknown>)[key];
    const valid = Array.isArray(example)
      ? Array.isArray(candidate) &&
        candidate.length === example.length &&
        candidate.every((item) => typeof item === "string" && item.trim())
      : typeof candidate === "string" && candidate.trim();
    return [key, valid ? candidate : example];
  });
  return Object.fromEntries(entries) as GuideCopy;
}
export function FirstGuide({
  name,
  image,
  english,
  arabicCopy,
}: {
  name: string;
  image?: string;
  english: unknown;
  arabicCopy: unknown;
}) {
  const owner = useSession((state) => state.user?.id);
  const [open, setOpen] = useState(() => !read(guideKey));
  const [step, setStep] = useState(0);
  const [arabic, setArabic] = useState(false);
  const [goal, setGoal] = useState(2);
  const [experience, setExperience] = useState(0);
  const [engine, setEngine] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const startTour = useTour((state) => state.set);
  const labels = arabic
    ? configuredCopy(arabicCopy, copy.ar)
    : configuredCopy(english, copy.en);

  useEffect(() => {
    const replay = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener("gamedev:replay-guide", replay);
    return () => window.removeEventListener("gamedev:replay-guide", replay);
  }, []);
  useEffect(() => {
    if (open && dialog.current && !dialog.current.open)
      dialog.current.showModal();
  }, [open]);
  useEffect(() => {
    const completion = read(guideKey);
    if (owner && completion) {
      try {
        localStorage.setItem(guideKey + ":" + owner, completion);
      } catch {
        /* Storage may be disabled. */
      }
    }
  }, [owner]);

  const close = () => {
    const result = JSON.stringify({
      language: arabic ? "ar" : "en",
      goal,
      experience,
      engine,
    });
    try {
      localStorage.setItem(guideKey, result);
      if (owner) localStorage.setItem(guideKey + ":" + owner, result);
    } catch {
      /* Skip still works for the current session. */
    }
    setOpen(false);
  };
  if (!open) return null;
  const options =
    step === 1
      ? ["English", "العربية"]
      : step === 2
        ? labels.goals
        : step === 3
          ? labels.experience
          : labels.engines;
  return (
    <dialog
      ref={dialog}
      className="account-dialog first-guide"
      aria-labelledby="first-guide-title"
      dir={arabic ? "rtl" : "ltr"}
      lang={arabic ? "ar" : "en"}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="card stack">
        <div className="bar first-guide-dots" aria-label={`${step + 1} / 6`}>
          {labels.steps.map((title, index) => (
            <span
              key={title}
              aria-current={index === step ? "step" : undefined}
            />
          ))}
        </div>
        <h1 id="first-guide-title">
          {step === 0 ? name + ": " + labels.steps[step] : labels.steps[step]}
        </h1>
        {step === 0 && (
          <>
            <Slot name="guide_image" size="1200×600" src={image} />
            <p>{labels.intro}</p>
          </>
        )}
        {step >= 1 && step <= 4 && (
          <div className="stack">
            {options.map((label, index) => (
              <Button
                key={label}
                aria-pressed={
                  index ===
                  (step === 1
                    ? Number(arabic)
                    : step === 2
                      ? goal
                      : step === 3
                        ? experience
                        : engine)
                }
                onClick={() => {
                  if (step === 1) setArabic(index === 1);
                  if (step === 2) setGoal(index);
                  if (step === 3) setExperience(index);
                  if (step === 4) setEngine(index);
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
        {step === 5 && (
          <div className="stack">
            <SocialButtons />
            <Button
              onClick={() => {
                close();
                navigate("/signin");
              }}
            >
              {labels.email}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                close();
                startTour(0, goal === 1 ? "/create/tutorials" : "/create");
              }}
            >
              {labels.guest}
            </Button>
            <Button
              onClick={() => {
                close();
                navigate(goal === 1 ? "/create/tutorials" : "/create");
              }}
            >
              {goal === 1 ? labels.tutorial : labels.project}
            </Button>
          </div>
        )}
        <div className="bar">
          {step > 0 && (
            <Button onClick={() => setStep(step - 1)}>{labels.back}</Button>
          )}
          {step < 5 && (
            <Button variant="primary" onClick={() => setStep(step + 1)}>
              {labels.next}
            </Button>
          )}
          <Button variant="quiet" onClick={close}>
            {labels.skip}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
