import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Button } from "../../components/ui";
import { deviceStorage, registerProfileStore } from "../../lib/device-storage";
import type { EngineGuide } from "./model";

const useInstructionChecklist = create<{
  completed: Record<string, string[]>;
  save: (key: string, steps: string[]) => void;
}>()(
  persist(
    (set) => ({
      completed: {},
      save: (key, steps) =>
        set((state) => ({ completed: { ...state.completed, [key]: steps } })),
    }),
    {
      name: "instruction-checklist",
      storage: createJSONStorage(() => deviceStorage),
      skipHydration: true,
    },
  ),
);
registerProfileStore(
  () =>
    useInstructionChecklist.setState(
      useInstructionChecklist.getInitialState(),
      true,
    ),
  () => useInstructionChecklist.persist.rehydrate(),
);

export function useInstructionComplete(task: string, guides: EngineGuide[]) {
  return useInstructionChecklist((state) =>
    guides.some(
      ({ engine, steps }) =>
        steps.length > 0 &&
        steps.every((step) =>
          state.completed[task + ":" + engine]?.includes(step),
        ),
    ),
  );
}

export function InstructionChecklist({
  task,
  steps,
}: {
  task: string;
  steps: string[];
}) {
  const saved = useInstructionChecklist((state) => state.completed[task]);
  const save = useInstructionChecklist((state) => state.save);
  const checked = steps.filter((step) => saved?.includes(step));
  return (
    <div className="stack">
      <ol>
        {steps.map((step) => (
          <li key={step}>
            <label className="bar">
              <input
                type="checkbox"
                checked={checked.includes(step)}
                onChange={(event) =>
                  save(
                    task,
                    event.target.checked
                      ? [...checked, step]
                      : checked.filter((item) => item !== step),
                  )
                }
              />
              {step}
            </label>
          </li>
        ))}
      </ol>
      <div className="actions">
        <span role="status">
          {checked.length} of {steps.length} steps done
        </span>
        <Button
          disabled={checked.length === steps.length}
          onClick={() => save(task, steps)}
        >
          I've done it
        </Button>
      </div>
    </div>
  );
}
