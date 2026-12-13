const palettes = [
  ["Amber", "#fdcb6e"],
  ["Mint", "#00cec9"],
  ["Violet", "#a29bfe"],
  ["Rose", "#ff7675"],
  ["Sky", "#74b9ff"],
  ["Lime", "#badc58"],
  ["Silver", "#dfe6e9"],
  ["Coral", "#fab1a0"],
  ["Ocean", "#0984e3"],
  ["Orchid", "#e056fd"],
  ["Ivory", "#ffeaa7"],
] as const;

export const studioAssets = palettes.flatMap(([name, color]) =>
  (["Coin", "Gem", "Tile"] as const).map((kind) => ({
    id: kind.toLowerCase() + "-" + name.toLowerCase(),
    name:
      kind === "Coin" && name === "Amber"
        ? "Coin"
        : name + " " + kind.toLowerCase(),
    kind,
    color,
  })),
);
