import type { Appearance } from "../features/settings/themes";
import { deviceStorage, registerProfileStore } from "./device-storage";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
export const frameStyles = [
  "solid",
  "dashed",
  "dotted",
  "double",
  "glow",
] as const;
export const frameColors = [
  "#fdcb6e",
  "#00cec9",
  "#6c5ce7",
  "#ff7675",
  "#55efc4",
  "#74b9ff",
  "#fd79a8",
  "#ffffff",
] as const;
export type CustomFrame = {
  color: string;
  width: number;
  style: (typeof frameStyles)[number];
};
export type Preferences = {
  appearance?: Appearance;
  theme: "dark" | "light" | "midnight" | "studio";
  scale: number;
  density: "comfortable" | "compact";
  accent: string;
  fontSize: number;
  codeTheme: "dark" | "light";
  frame: string;
  badge: string;
  profileIcon: string;
  banner: string;
  customFrame: CustomFrame;
  sidebar: string[];
  widgets: string[];
  language: string;
  surface: string;
  pinned: string[];
};
export const defaults: Preferences = {
  theme: "dark",
  scale: 100,
  density: "comfortable",
  accent: "#6c5ce7",
  fontSize: 16,
  codeTheme: "dark",
  frame: "none",
  badge: "",
  profileIcon: "",
  banner: "",
  customFrame: { color: "#fdcb6e", width: 3, style: "solid" },
  sidebar: [],
  widgets: [],
  language: "en",
  surface: "",
  pinned: [],
};
export const usePreferences = create<{
  preferences: Preferences;
  hydrated: boolean;
  onChange?: (patch: Partial<Preferences>) => void;
  applyRemote: (patch: Partial<Preferences>) => void;
  set: (patch: Partial<Preferences>) => void;
}>()(
  persist(
    (set, get) => ({
      preferences: defaults,
      hydrated: false,
      applyRemote: (patch) =>
        set(({ preferences }) => ({
          preferences: { ...preferences, ...patch },
        })),
      set: (patch) => {
        get().applyRemote(patch);
        get().onChange?.(patch);
      },
    }),
    {
      name: "app-preferences",
      storage: createJSONStorage(() => deviceStorage),
      skipHydration: true,
      partialize: ({ preferences }) => ({ preferences }),
    },
  ),
);

void usePreferences.persist.onFinishHydration(() =>
  usePreferences.setState({ hydrated: true }),
);

registerProfileStore(
  () => usePreferences.setState(usePreferences.getInitialState(), true),
  () => usePreferences.persist.rehydrate(),
);
