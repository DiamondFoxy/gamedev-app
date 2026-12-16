// Draws one "where to find it" map per engine and panel: a simplified window
// of that editor with the named panel highlighted in lime and labelled.
// Reads the panels from content/learning, so run it after content:build.
// Run: node scripts/art/make-where.mjs  (writes public/learning/where/*.svg)
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const OUT = "public/learning/where";
const LIME = "#B8F15A";
const W = 1000;
const H = 560;
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const slug = (engine, panel) =>
  engine +
  "-" +
  panel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const wherePicture = (engine, panel) =>
  `/learning/where/${slug(engine, panel)}.svg`;

// Each editor: its title, tint and regions [x, y, w, h, label, keywords].
const editors = {
  visual: {
    title: "GameSprout · Our Visual Editor",
    tint: "#8B7CFF",
    regions: [
      [
        0,
        0,
        1000,
        56,
        "Create toolbar",
        ["create toolbar", "create", "toolbar", "play"],
      ],
      [0, 56, 220, 504, "Node list", ["node list", "node", "nodes"]],
      [
        220,
        56,
        560,
        364,
        "Scene preview",
        ["scene preview", "preview", "graph", "scene"],
      ],
      [780, 56, 220, 504, "Inspector", ["inspector", "properties"]],
      [220, 420, 560, 140, "Assets panel", ["assets panel", "assets", "asset"]],
    ],
  },
  unity: {
    title: "Unity 6 LTS",
    tint: "#B8F15A",
    regions: [
      [0, 0, 1000, 48, "Toolbar", ["toolbar", "play", "menu", "window menu"]],
      [0, 48, 200, 330, "Hierarchy", ["hierarchy"]],
      [
        200,
        48,
        560,
        330,
        "Scene / Game view",
        ["game view", "scene view", "scene", "game"],
      ],
      [760, 48, 240, 512, "Inspector", ["inspector", "component"]],
      [
        0,
        378,
        760,
        182,
        "Project / Console",
        ["project", "console", "project window", "assets"],
      ],
    ],
    windows: [
      ["Code editor", ["code editor", "script", "visual studio", "ide"]],
      ["Build Profiles", ["build profiles", "build settings", "build"]],
      ["Package Manager", ["package manager"]],
      ["Animation window", ["animation", "animator", "timeline"]],
      ["Lighting window", ["lighting"]],
      ["Profiler", ["profiler", "frame debugger"]],
      [
        "Project Settings",
        ["project settings", "player settings", "settings", "preferences"],
      ],
    ],
  },
  unreal: {
    title: "Unreal Engine 5",
    tint: "#6EA8FF",
    regions: [
      [
        0,
        0,
        1000,
        48,
        "Level Editor toolbar",
        ["toolbar", "level editor", "play", "menu"],
      ],
      [
        0,
        48,
        200,
        330,
        "Components",
        ["place actors", "components", "my blueprint"],
      ],
      [
        200,
        48,
        560,
        330,
        "Viewport / Event Graph",
        ["viewport", "event graph", "graph"],
      ],
      [760, 48, 240, 180, "Outliner", ["outliner", "world outliner"]],
      [760, 228, 240, 332, "Details", ["details", "detail"]],
      [
        0,
        378,
        760,
        182,
        "Content Browser / Output Log",
        ["content browser", "output log", "console", "log", "content"],
      ],
    ],
    windows: [
      [
        "Project Settings",
        ["project settings", "settings", "preferences", "editor preferences"],
      ],
      ["Material Editor", ["material"]],
      ["Platforms menu", ["platforms", "package", "packaging"]],
      ["Flipbook editor", ["flipbook", "paper2d", "sprite"]],
      ["Unreal Insights", ["insights", "profil"]],
      ["Project Browser", ["project browser", "new project"]],
      ["Animation editor", ["animation", "sequencer", "blend"]],
      ["Behavior Tree editor", ["behavior tree", "blackboard"]],
      ["Widget Blueprint designer", ["widget", "umg"]],
      ["Niagara editor", ["niagara", "particle"]],
    ],
  },
  godot: {
    title: "Godot 4",
    tint: "#478CBF",
    regions: [
      [
        0,
        0,
        1000,
        48,
        "Run bar",
        ["run bar", "run", "play", "toolbar", "menu"],
      ],
      [0, 48, 220, 260, "Scene dock", ["scene dock", "scene tree", "scene"]],
      [0, 308, 220, 252, "FileSystem dock", ["filesystem", "file system"]],
      [
        220,
        48,
        540,
        360,
        "Viewport / Script",
        ["viewport", "script editor", "script", "2d", "3d", "editor"],
      ],
      [760, 48, 240, 512, "Inspector", ["inspector", "node dock", "signals"]],
      [
        220,
        408,
        540,
        152,
        "Output / Debugger",
        [
          "output",
          "debugger",
          "audio bus",
          "spriteframes",
          "replication",
          "animation",
          "bottom",
        ],
      ],
    ],
    windows: [
      ["Export dialog", ["export"]],
      [
        "Project Settings",
        ["project settings", "settings", "input map", "autoload"],
      ],
      ["Editor Settings", ["editor settings"]],
      ["Asset Library", ["asset library", "assetlib"]],
    ],
  },
};

function draw(engine, panel) {
  const editor = editors[engine];
  const text = panel.toLowerCase();
  // A dialog wins when the panel names a separate window, else match regions.
  const dialog = editor.windows?.find(([, keys]) =>
    keys.some((k) => text.includes(k)),
  );
  const parts = text.split(/\s*(?:,| and | & |\/)\s*/).filter(Boolean);
  const lit = new Set();
  for (const part of parts)
    editor.regions.forEach(([, , , , , keys], i) => {
      if (keys.some((k) => part.includes(k) || k.includes(part))) lit.add(i);
    });
  if (!dialog && lit.size === 0) lit.add(2);
  let svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H + 64}" width="${W}" height="${H + 64}" font-family="Inter, Segoe UI, sans-serif">` +
    `<rect width="${W}" height="${H + 64}" fill="#0E1A24"/>`;
  editor.regions.forEach(([x, y, w, h, label], i) => {
    const on = lit.has(i) && !dialog;
    svg +=
      `<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="8" fill="${on ? LIME : "#18212A"}" fill-opacity="${on ? 0.16 : 1}" stroke="${on ? LIME : "#26313C"}" stroke-width="${on ? 5 : 2}"/>` +
      `<text x="${x + w / 2}" y="${y + Math.min(h / 2, 40) + 8}" text-anchor="middle" font-size="${h < 60 ? 18 : 22}" font-weight="${on ? 800 : 500}" fill="${on ? LIME : "#8C99A6"}">${esc(label)}</text>`;
    if (!on && h > 120)
      for (let row = 0; row < Math.min(4, Math.floor((h - 70) / 34)); row++)
        svg += `<rect x="${x + 22}" y="${y + 70 + row * 34}" width="${w * (0.45 + ((row * 37) % 40) / 100)}" height="12" rx="6" fill="#26313C"/>`;
  });
  svg += `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="10" fill="none" stroke="${editor.tint}" stroke-opacity="0.6" stroke-width="2"/>`;
  if (dialog) {
    svg +=
      `<rect x="0" y="0" width="${W}" height="${H}" fill="#000" fill-opacity="0.45"/>` +
      `<rect x="250" y="110" width="500" height="320" rx="14" fill="#18212A" stroke="${LIME}" stroke-width="5"/>` +
      `<rect x="250" y="110" width="500" height="46" rx="14" fill="${LIME}" fill-opacity="0.18"/>` +
      `<text x="500" y="141" text-anchor="middle" font-size="24" font-weight="800" fill="${LIME}">${esc(dialog[0])}</text>` +
      [0, 1, 2, 3, 4]
        .map(
          (r) =>
            `<rect x="280" y="${186 + r * 44}" width="${200 + ((r * 53) % 220)}" height="14" rx="7" fill="#26313C"/>`,
        )
        .join("");
  }
  svg +=
    `<rect x="0" y="${H}" width="${W}" height="64" fill="#111921"/>` +
    `<circle cx="34" cy="${H + 32}" r="12" fill="${LIME}"/>` +
    `<text x="58" y="${H + 40}" font-size="22" fill="#F3F6F8"><tspan font-weight="800">${esc(editor.title)}</tspan><tspan fill="#8C99A6">  ·  Look in: </tspan><tspan font-weight="800" fill="${LIME}">${esc(panel)}</tspan></text>` +
    "</svg>\n";
  return svg;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const seen = new Set();
  for (const folder of ["tutorials", "chapters", "glossary"])
    for (const file of readdirSync(join("content/learning", folder))) {
      const item = JSON.parse(
        readFileSync(join("content/learning", folder, file), "utf8"),
      );
      for (const [engine, where] of Object.entries(item.where)) {
        // Unity and Unreal use real screenshots (engine-photos.mjs).
        if (engine === "unity" || engine === "unreal") continue;
        const key = slug(engine, where.panel);
        if (seen.has(key)) continue;
        seen.add(key);
        writeFileSync(join(OUT, key + ".svg"), draw(engine, where.panel));
      }
    }
  console.log(`Wrote ${seen.size} where-to-find-it maps to ${OUT}`);
}
