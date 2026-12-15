export const channels = [
  "primary",
  "secondary",
  "accent",
  "background",
  "sidebar",
  "cards",
  "text",
  "muted",
  "success",
  "warning",
  "error",
] as const;
export type Channel = (typeof channels)[number];
export type Palette = Record<Channel, string>;
export type Theme = {
  id: string;
  name: string;
  colors: Palette;
  free?: boolean;
  reward?: string;
};
export const midnight: Palette = {
  primary: "#6c5ce7",
  secondary: "#33334a",
  accent: "#00cec9",
  background: "#1e1e2e",
  sidebar: "#181825",
  cards: "#262637",
  text: "#f6f5ff",
  muted: "#9aa0b4",
  success: "#55dca4",
  warning: "#fdcb6e",
  error: "#ff6b6b",
};
const palette = (colors: Partial<Palette>): Palette => ({
  ...midnight,
  ...colors,
});
export const presets: Theme[] = [
  {
    id: "midnight-purple",
    name: "Midnight Purple",
    colors: midnight,
    free: true,
  },
  {
    id: "ocean-blue",
    name: "Ocean Blue",
    free: true,
    colors: palette({
      primary: "#287cbd",
      background: "#13233a",
      sidebar: "#0e1a2d",
      cards: "#1c324c",
      secondary: "#345775",
      accent: "#6adce8",
      muted: "#b4c9da",
    }),
  },
  {
    id: "forest-green",
    name: "Forest Green",
    free: true,
    colors: palette({
      primary: "#388c5a",
      background: "#17271e",
      sidebar: "#101c15",
      cards: "#22382a",
      secondary: "#395640",
      accent: "#a5e887",
      muted: "#b3c9b5",
    }),
  },
  {
    id: "sunset-orange",
    name: "Sunset Orange",
    colors: palette({
      primary: "#bc5428",
      background: "#352224",
      sidebar: "#281820",
      cards: "#492e2e",
      secondary: "#77504c",
      accent: "#ffb079",
      muted: "#dfbeb9",
    }),
  },
  {
    id: "cherry-red",
    name: "Cherry Red",
    colors: palette({
      primary: "#b53859",
      background: "#331c28",
      sidebar: "#27121d",
      cards: "#442636",
      secondary: "#663f51",
      accent: "#ff96b8",
      muted: "#e0b7c6",
    }),
  },
  {
    id: "cyber-neon",
    name: "Cyber Neon",
    reward: "neon",
    colors: palette({
      primary: "#9c49f4",
      background: "#1c1234",
      sidebar: "#120a25",
      cards: "#261940",
      secondary: "#563467",
      accent: "#58ffd7",
      muted: "#bfb1df",
    }),
  },
  {
    id: "retro-amber",
    name: "Retro Amber",
    reward: "retro",
    colors: palette({
      primary: "#bb751e",
      background: "#2c2619",
      sidebar: "#211b11",
      cards: "#3a3222",
      secondary: "#695435",
      accent: "#ffd182",
      muted: "#dcc3a0",
    }),
  },
  {
    id: "lava-forge",
    name: "Lava Forge",
    reward: "lava-forge",
    colors: palette({
      primary: "#e17055",
      secondary: "#5a3a32",
      accent: "#fdcb6e",
      background: "#1c1412",
      sidebar: "#150f0d",
      cards: "#2a1d19",
      text: "#fff4ef",
      muted: "#d9b8ab",
    }),
  },
  {
    id: "arcade-pink",
    name: "Arcade Pink",
    reward: "arcade-pink",
    colors: palette({
      primary: "#e84393",
      secondary: "#4a2a4f",
      accent: "#00cec9",
      background: "#1d1424",
      sidebar: "#160f1c",
      cards: "#2a1d33",
      text: "#fff0fa",
      muted: "#d6b4cf",
    }),
  },
  {
    id: "deep-space",
    name: "Deep Space",
    reward: "deep-space",
    colors: palette({
      primary: "#7c83fd",
      secondary: "#2e3458",
      accent: "#9ee7ff",
      background: "#0c0f24",
      sidebar: "#080a1a",
      cards: "#151a38",
      text: "#eef1ff",
      muted: "#aab2dd",
    }),
  },
  {
    id: "mint-pixel",
    name: "Mint Pixel",
    reward: "mint-pixel",
    colors: palette({
      primary: "#00b894",
      secondary: "#2f5249",
      accent: "#81ecec",
      background: "#0f1f1b",
      sidebar: "#0a1714",
      cards: "#173029",
      text: "#ecfff9",
      muted: "#a9d6c9",
    }),
  },
  {
    id: "royal-gold",
    name: "Royal Gold",
    reward: "royal-gold",
    colors: palette({
      primary: "#d4a017",
      secondary: "#4b3a66",
      accent: "#f5d76e",
      background: "#1a1326",
      sidebar: "#130d1d",
      cards: "#261c38",
      text: "#fff8e6",
      muted: "#d8c9a6",
    }),
  },
  {
    id: "synthwave",
    name: "Synthwave",
    reward: "synthwave",
    colors: palette({
      primary: "#ff2a6d",
      secondary: "#45306b",
      accent: "#05d9e8",
      background: "#140f2d",
      sidebar: "#0e0a22",
      cards: "#211a45",
      text: "#fdf0ff",
      muted: "#c3b3e6",
    }),
  },
  {
    id: "nord",
    name: "Nord",
    colors: palette({
      primary: "#81a1c1",
      background: "#2e3440",
      sidebar: "#292f3b",
      cards: "#3b4252",
      secondary: "#4c566a",
      accent: "#88c0d0",
      text: "#eceff4",
      muted: "#d8dee9",
    }),
  },
  {
    id: "dracula",
    name: "Dracula",
    colors: palette({
      primary: "#bd93f9",
      background: "#282a36",
      sidebar: "#21222c",
      cards: "#343746",
      secondary: "#555973",
      accent: "#8be9fd",
      text: "#f8f8f2",
      muted: "#c2c7e4",
      success: "#50fa7b",
      error: "#ff5555",
    }),
  },
  {
    id: "high-contrast",
    name: "High Contrast",
    colors: palette({
      primary: "#fff450",
      background: "#000000",
      sidebar: "#0b0b0b",
      cards: "#161616",
      secondary: "#a0a0a0",
      accent: "#61fbff",
      text: "#ffffff",
      muted: "#ececec",
      warning: "#fff450",
    }),
  },
  {
    id: "pure-light",
    name: "Pure Light",
    free: true,
    colors: palette({
      primary: "#5341cb",
      background: "#ffffff",
      sidebar: "#f6f6ff",
      cards: "#fbfbff",
      secondary: "#cbcbe3",
      accent: "#007f7b",
      text: "#16162a",
      muted: "#4e5264",
      success: "#166346",
      warning: "#8a4609",
      error: "#a51e3d",
    }),
  },
  {
    id: "soft-light",
    name: "Soft Light",
    colors: palette({
      primary: "#79528f",
      background: "#f7f2f0",
      sidebar: "#fff7f1",
      cards: "#fffcfa",
      secondary: "#e5cfd4",
      accent: "#835e85",
      text: "#3d2938",
      muted: "#655265",
      success: "#23644a",
      warning: "#8d4b0b",
      error: "#9c2644",
    }),
  },
];
export const appearanceDefaults = {
  selected: "",
  scheme: "preset",
  textSize: 100,
  corner: "medium",
  font: "Inter",
  density: "comfortable",
  side: "left",
  icons: false,
  hidden: [] as string[],
  order: [] as string[],
  backgroundMode: "solid",
  backgroundImage: "",
  gradient: "#302557",
  blur: 0,
  dim: 25,
  editorTheme: "Dark+",
  editorSize: 14,
  motion: "full",
  highContrast: false,
  bigTargets: false,
  dyslexia: false,
  custom: [] as Theme[],
};
export type Appearance = typeof appearanceDefaults;
export function luminance(hex: string) {
  const rgb = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map((value) => {
      const ratio = parseInt(value, 16) / 255;
      return ratio <= 0.04045
        ? ratio / 12.92
        : ((ratio + 0.055) / 1.055) ** 2.4;
    }) ?? [0, 0, 0];
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
export function ratio(first: string, second: string) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
export function failures(colors: Palette) {
  return ["background", "sidebar", "cards"].flatMap((surface) =>
    ["text", "muted"].flatMap((ink) => {
      const value = ratio(colors[surface as Channel], colors[ink as Channel]);
      return value < 4.5
        ? [ink + " on " + surface + " · " + value.toFixed(2) + ":1"]
        : [];
    }),
  );
}
export function isPalette(value: unknown): value is Palette {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return channels.every(
    (channel) =>
      typeof data[channel] === "string" &&
      /^#[a-f0-9]{6}$/i.test(data[channel]),
  );
}
export function customTheme(value: unknown): Theme {
  if (!value || typeof value !== "object")
    throw Error("Choose a theme JSON file.");
  const item = value as Partial<Theme>;
  if (
    typeof item.name !== "string" ||
    !item.name.trim() ||
    item.name.length > 64 ||
    !isPalette(item.colors)
  )
    throw Error("A theme needs a name and eleven six-digit hex colors.");
  return {
    id: crypto.randomUUID(),
    name: item.name.trim(),
    colors: item.colors,
  };
}
export function availableTheme(
  theme: Theme,
  pro: boolean,
  owned: Record<string, number>,
) {
  return (
    pro || Boolean(theme.free || (theme.reward && owned[theme.reward] > 0))
  );
}
export function publishedThemes(data?: Record<string, unknown>): Theme[] {
  return Object.entries(data ?? {}).flatMap(([id, value]) => {
    const row = value as Partial<Theme> | undefined;
    return row && typeof row.name === "string" && isPalette(row.colors)
      ? [
          {
            id,
            name: row.name.slice(0, 64),
            colors: row.colors,
            free: row.free === true,
            ...(typeof row.reward === "string" && row.reward
              ? { reward: row.reward.slice(0, 64) }
              : {}),
          },
        ]
      : [];
  });
}
/** Theme parts that can be taken from different themes and mixed. */
export const slices = [
  ["surfaces", "Surfaces", ["background", "sidebar", "cards"]],
  ["accents", "Accents", ["primary", "accent", "secondary"]],
  ["text", "Text", ["text", "muted"]],
  ["status", "Status colours", ["success", "warning", "error"]],
] as const satisfies readonly (readonly [string, string, readonly Channel[]])[];
export type Slice = (typeof slices)[number][0];
export function mixSlice(
  colors: Palette,
  slice: Slice,
  from: Palette,
): Palette {
  const parts = slices.find(([id]) => id === slice)?.[2] ?? [];
  return {
    ...colors,
    ...Object.fromEntries(parts.map((channel) => [channel, from[channel]])),
  };
}
/** Which theme a slice currently matches, if any. */
export function sliceSource(colors: Palette, slice: Slice, themes: Theme[]) {
  const parts = slices.find(([id]) => id === slice)?.[2] ?? [];
  return themes.find((theme) =>
    parts.every(
      (channel) =>
        theme.colors[channel].toLowerCase() === colors[channel].toLowerCase(),
    ),
  )?.id;
}
