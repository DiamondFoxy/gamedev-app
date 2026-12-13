import { useEffect, useState } from "react";
import { useContent } from "../admin/local-data";
import type { Preferences } from "../../lib/preferences";
import {
  appearanceDefaults,
  availableTheme,
  luminance,
  presets,
  publishedThemes,
  ratio,
  type Palette,
} from "./themes";
const variables: Record<keyof Palette, string> = {
  primary: "--accent",
  secondary: "--border",
  accent: "--free",
  background: "--bg",
  sidebar: "--side",
  cards: "--card",
  text: "--text",
  muted: "--muted",
  success: "--success",
  warning: "--warning",
  error: "--danger",
};
const fonts: Record<string, string> = {
  Inter: 'Inter, "Segoe UI", sans-serif',
  Poppins: 'Poppins, "Segoe UI", sans-serif',
  "Segoe UI": '"Segoe UI", sans-serif',
  OpenDyslexic: "OpenDyslexic, sans-serif",
  System: "system-ui, sans-serif",
};

export function useThemeRuntime(
  preferences: Preferences,
  pro: boolean,
  inventory: Record<string, number>,
  defaultTheme: string,
) {
  const appearance = { ...appearanceDefaults, ...preferences.appearance };
  const [systemLight, setSystemLight] = useState(
    () => matchMedia("(prefers-color-scheme: light)").matches,
  );
  const localThemes = useContent().data?.content.themes;
  useEffect(() => {
    const pref = matchMedia("(prefers-color-scheme: light)");
    const listener = () => setSystemLight(pref.matches);
    pref.addEventListener("change", listener);
    return () => pref.removeEventListener("change", listener);
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    const style = root.style;
    const app = { ...appearanceDefaults, ...preferences.appearance };
    const themes = [...presets, ...publishedThemes(localThemes), ...app.custom];
    const key = app.selected || defaultTheme;
    const requested = themes.find(
      (theme) => theme.id === key && availableTheme(theme, pro, inventory),
    );
    const system =
      app.scheme === "system" ? systemLight : app.scheme === "light";
    const tone =
      app.scheme === "preset"
        ? requested
        : themes.find(
            (theme) => theme.id === (system ? "pure-light" : "midnight-purple"),
          );
    const theme =
      pro && app.highContrast
        ? presets.find((theme) => theme.id === "high-contrast")
        : tone;
    const legacy =
      !app.selected &&
      (!defaultTheme || defaultTheme === "midnight-purple") &&
      app.scheme === "preset" &&
      preferences.theme !== "dark" &&
      !(pro && app.highContrast);
    const colors = legacy ? undefined : theme?.colors;
    for (const [channel, variable] of Object.entries(variables)) {
      if (colors) style.setProperty(variable, colors[channel as keyof Palette]);
      else if (!["--accent", "--card"].includes(variable))
        style.removeProperty(variable);
    }
    if (colors) {
      style.colorScheme =
        luminance(colors.background) > 0.45 ? "light" : "dark";
      style.setProperty(
        "--on-accent",
        ratio(colors.primary, "#ffffff") >= ratio(colors.primary, "#131320")
          ? "#ffffff"
          : "#131320",
      );
    } else style.removeProperty("color-scheme");
    root.dataset.corner = pro ? app.corner : "medium";
    root.dataset.sidebarSide = pro ? app.side : "left";
    root.dataset.sidebarIcons = String(pro && app.icons);
    root.dataset.bigTargets = String(pro && app.bigTargets);
    root.dataset.motion = pro ? app.motion : "full";
    root.dataset.backgroundMode = pro ? app.backgroundMode : "solid";
    if (pro) root.dataset.density = app.density;
    if (app.textSize !== 100)
      style.setProperty("--body-size", (16 * app.textSize) / 100 + "px");
    style.setProperty(
      "--appearance-font",
      pro
        ? (fonts[app.dyslexia ? "OpenDyslexic" : app.font] ?? fonts.Inter)
        : "",
    );
    style.setProperty("--background-end", app.gradient);
    style.setProperty("--background-blur", app.blur + "px");
    style.setProperty("--background-dim", String(app.dim / 100));
    if (
      pro &&
      /^data:image\/(png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(
        app.backgroundImage,
      )
    )
      style.setProperty(
        "--background-picture",
        'url("' + app.backgroundImage + '")',
      );
    else style.removeProperty("--background-picture");
  }, [preferences, pro, inventory, defaultTheme, systemLight, localThemes]);
  return appearance;
}
