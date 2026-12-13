import type { Resume } from "../../lib/sync";
import { deviceStorage, registerProfileStore } from "../../lib/device-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
export type Activity = {
  lesson: string;
  kind: "step" | "quiz" | "complete";
  index: number;
  choice?: number;
  created_at?: string;
};
export function activityKey(a: Activity) {
  return [a.lesson, a.kind, a.index].join(":");
}
export const useGuest = create<{
  activities: Record<string, Activity>;
  last: string;
  position?: Resume;
  hydrated: boolean;
  dismissed: boolean;
  add: (activity: Activity) => void;
  resume: (id: string, step?: number) => void;
  dismiss: () => void;
  clear: () => void;
}>()(
  persist(
    (set) => ({
      activities: {},
      hydrated: false,
      last: "",
      dismissed: false,
      add: (a) =>
        set(({ activities }) => {
          const key = activityKey(a);
          return activities[key]
            ? { activities }
            : {
                activities: {
                  ...activities,
                  [key]: { ...a, created_at: new Date().toISOString() },
                },
              };
        }),
      resume: (last, step = 0) =>
        set({
          last,
          position: { lesson: last, step, time: new Date().toISOString() },
        }),
      dismiss: () => set({ dismissed: true }),
      clear: () => set({ activities: {}, last: "", position: undefined }),
    }),
    {
      name: "guest-learning",
      storage: createJSONStorage(() => deviceStorage),
      skipHydration: true,
      partialize: ({ activities, last, position, dismissed }) => ({
        activities,
        last,
        position,
        dismissed,
      }),
      onRehydrateStorage: () => () => {
        useGuest.setState({ hydrated: true });
      },
    },
  ),
);

export function useProgress() {
  const state = useGuest();
  return {
    activities: state.activities,
    last: state.last,
    position: state.position,
    ready: state.hydrated,
    resume: state.resume,
    async record(activity: Activity) {
      useGuest.getState().add(activity);
    },
  };
}

registerProfileStore(
  () => useGuest.setState(useGuest.getInitialState(), true),
  () => useGuest.persist.rehydrate(),
);
