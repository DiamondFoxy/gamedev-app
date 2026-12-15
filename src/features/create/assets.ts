import type { ShopItem } from "../rewards/model";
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

export async function synthesize(
  audio: AudioContext,
  notes: readonly number[],
) {
  await audio.resume();
  if (audio.state !== "running") return;
  const start = audio.currentTime;
  notes.forEach((pitch, index) => {
    const time = start + index * 0.115;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = Math.max(110, Math.min(1200, pitch || 440));
    gain.gain.setValueAtTime(0.035, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.12);
  });
}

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

export const studioSounds = [
  ["Jump", "Movement", [260, 390, 520]],
  ["Coin", "Rewards", [650, 980]],
  ["Hit", "Effects", [230, 120, 110]],
  ["Click", "Interface", [620]],
  ["Win", "Rewards", [392, 523, 659, 784]],
  ["Lose", "Effects", [400, 300, 180]],
  ["Dash", "Movement", [200, 300, 550]],
  ["Bounce", "Movement", [490, 380, 490]],
  ["Gem", "Rewards", [700, 920, 1100]],
  ["Unlock", "Rewards", [330, 440, 550]],
  ["Select", "Interface", [440, 660]],
  ["Cancel", "Interface", [500, 250]],
  ["Alert", "Effects", [830, 550, 830]],
  ["Arcade phrase", "Music", [262, 329, 392, 329, 294, 349, 440, 349]],
  ["Forest phrase", "Music", [330, 392, 523, 392, 294, 349, 440, 349]],
] as const;

/** Assets from Rewards studio packs the learner owns. */
export function rewardPackAssets(
  shop: ShopItem[],
  owned: Record<string, number>,
) {
  return shop.flatMap((item) =>
    item.kind === "asset" && owned[item.id] > 0
      ? (item.assets ?? []).map((asset, index) => ({
          id: "reward-" + item.id + "-" + index,
          name: asset.name,
          kind: asset.kind,
          color: asset.color,
          reward: item.title,
        }))
      : [],
  );
}
