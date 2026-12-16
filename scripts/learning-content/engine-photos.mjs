// Real Unity 6.3 and Unreal Engine 5.9 screenshots (public/learning/photo),
// captured in GameSprout's own test projects. Each lesson's ② Where to find it
// shows the photo of that editor with the named panel highlighted; glossary
// terms, courses and chapter sections use them for their ① picture.
// Highlights are stored as percentages of the 2560×1392 capture.
import { readFileSync } from "node:fs";

const unityPanels = JSON.parse(
  readFileSync(new URL("./unity-panels.json", import.meta.url), "utf8"),
);
const SCREEN = [2560, 1392];
const pct = ([x, y, w, h]) => [
  +((x / SCREEN[0]) * 100).toFixed(2),
  +((y / SCREEN[1]) * 100).toFixed(2),
  +((w / SCREEN[0]) * 100).toFixed(2),
  +((h / SCREEN[1]) * 100).toFixed(2),
];
export const photo = (engine, shot) => `/learning/photo/${engine}/${shot}.jpg`;

/* ---------- Unity: panel boxes come from the capture logs ---------- */
const unityBox = (shot, panel) => {
  const box = unityPanels[shot]?.[panel];
  if (!box) throw new Error(`No ${panel} panel logged for Unity ${shot}`);
  return box;
};
const U = (shot, ...panels) => ({
  shot,
  boxes: panels.map(([panel, label]) => [label, unityBox(shot, panel)]),
});
const toolbar = ["MainToolbarWindow", "Toolbar"];
const hierarchy = ["Hierarchy", "Hierarchy"];
const scene = ["Scene", "Scene view"];
const game = ["Game", "Game view"];
const inspector = ["Inspector", "Inspector"];
const project = ["Project", "Project window"];
const consolePanel = ["Console", "Console"];
const own = (shot, panel, label) => U(shot, [panel, label]);
const vsEditor = {
  shot: "code-editor",
  boxes: [["Code editor", [0, 100, 2110, 1000]]],
};

const unityViews = [
  // Most specific first: the first matching rule wins.
  [/unity hub/, { shot: null, image: "/learning/unity/u1-hub.jpg", boxes: [] }],
  [/import settings/, U("inspector-import", inspector, project)],
  [/transport/, own("package-manager", "Package_Manager", "Package Manager")],
  [
    /package manager/,
    own("package-manager", "Package_Manager", "Package Manager"),
  ],
  [
    /profile analyzer/,
    own("profile-analyzer", "Profile_Analyzer", "Profile Analyzer"),
  ],
  [/profiler/, own("profiler", "Profiler", "Profiler")],
  [
    /device simulator/,
    own("device-simulator", "Simulator", "Device Simulator"),
  ],
  [/recorder/, own("recorder", "Recorder", "Recorder")],
  [/test runner/, own("test-runner", "Test_Runner", "Test Runner")],
  [/tile palette/, own("tile-palette", "Tile_Palette", "Tile Palette")],
  [/shader graph/, own("shader-graph", "Checker", "Shader Graph")],
  [/audio mixer/, own("audio-mixer", "Audio_Mixer", "Audio Mixer")],
  [/animator window|^animator/, own("animator", "Animator", "Animator")],
  [/animation/, own("animation", "Animation", "Animation")],
  [/build profiles/, own("build-profiles", "Build_Profiles", "Build Profiles")],
  [
    /project settings/,
    own(
      "project-settings-player",
      "Project_Settings",
      "Project Settings ▸ Player",
    ),
  ],
  [/code editor|visual studio|rider|^script$/, vsEditor],
  [/game view|console/, U("play-game-console", toolbar, game, consolePanel)],
  [/scene view|gizmos|probuilder/, U("main-ground", hierarchy, scene)],
  [
    /file menu|gameobject menu/,
    U("main-ground", ["MainToolbarWindow", "Menu bar and toolbar"]),
  ],
  [/color picker/, U("main-player", inspector)],
  [/project/, U("inspector-coin-prefab", project, inspector)],
  [/hierarchy/, U("main-player", hierarchy, inspector)],
  [/inspector/, U("main-player", inspector)],
  [/toolbar/, U("play-game-console", toolbar)],
];

/* ---------- Unreal: boxes measured on the captures ---------- */
const level = {
  menu: ["Menu bar", [0, 0, 760, 30]],
  toolbar: ["Level Editor toolbar", [0, 70, 2042, 50]],
  viewport: ["Level viewport", [0, 124, 2042, 786]],
  outliner: ["Outliner", [2045, 122, 515, 350]],
  details: ["Details", [2045, 474, 515, 860]],
  content: ["Content Browser", [0, 912, 2042, 422]],
  cmd: ["Console (Cmd)", [318, 1336, 504, 42]],
};
const bp = {
  toolbar: ["Blueprint toolbar (Compile)", [0, 70, 1530, 48]],
  components: ["Components", [0, 122, 392, 372]],
  myBlueprint: ["My Blueprint", [0, 492, 392, 536]],
  graph: ["Event Graph", [395, 122, 1525, 1212]],
  details: ["Details", [1922, 122, 638, 1212]],
};
const R = (shot, ...boxes) => ({ shot, boxes });
const whole = (shot, label) => R(shot, [label, [0, 40, 2560, 1295]]);

const unrealViews = [
  [
    /project browser/,
    R("project-browser", [
      "New Project (Project Browser)",
      [536, 155, 1485, 1058],
    ]),
  ],
  [/platforms/, R("platforms-menu", ["Platforms menu", [416, 26, 316, 410]])],
  [/file menu/, R("file-menu", ["File menu", [66, 26, 428, 708]])],
  [
    /project settings/,
    R("project-settings", ["Project Settings", [445, 240, 1658, 850]]),
  ],
  [
    /editor preferences/,
    R("editor-preferences", ["Editor Preferences", [445, 240, 1658, 850]]),
  ],
  [/plugins/, R("plugins", ["Plugins", [445, 240, 1658, 850]])],
  [
    /session frontend|insights/,
    R("session-frontend", ["Session Frontend", [650, 310, 1254, 750]]),
  ],
  [/material/, whole("material-editor", "Material Editor")],
  [/flipbook/, whole("flipbook-editor", "Flipbook editor")],
  [/tile map/, whole("tile-map-editor", "Tile Map editor")],
  [/widget/, whole("widget-designer", "Widget Blueprint Designer")],
  [/blackboard/, whole("blackboard", "Blackboard editor")],
  [/behavior tree/, whole("behavior-tree", "Behavior Tree editor")],
  [/sound cue|metasound/, whole("metasound", "MetaSound editor")],
  [/niagara/, whole("niagara", "Niagara editor")],
  [/sequencer/, whole("sequencer", "Sequencer")],
  [
    /ai controller/,
    R("ai-controller", ["Components and Details", [0, 122, 2560, 1212]]),
  ],
  [
    /output log/,
    R("play-output-log", level.toolbar, ["Output Log", [10, 880, 2530, 455]]),
  ],
  [/my blueprint/, R("blueprint-variable", bp.myBlueprint, bp.details)],
  [
    /event graph|blueprint debugger|blueprint editor/,
    R("event-graph", bp.graph, bp.myBlueprint),
  ],
  [/components/, R("blueprint-variable", bp.components, bp.details)],
  [
    /place actors/,
    R(
      "level-place-actors",
      ["Place Actors", [0, 124, 472, 786]],
      level.details,
    ),
  ],
  [/console/, R("level-crate", level.viewport, level.cmd)],
  [
    /content browser and details|details/,
    R("level-crate", level.content, level.details),
  ],
  [/content browser/, R("level-crate", level.content)],
  [/modes toolbar|toolbar/, R("level-crate", level.toolbar)],
  [/viewport/, R("level-crate", level.viewport, level.outliner)],
];

/** The real photo and highlighted panels for an engine's "where" panel. */
export function wherePhoto(engine, panel) {
  const views =
    engine === "unity" ? unityViews : engine === "unreal" ? unrealViews : null;
  if (!views) return null;
  const text = panel.toLowerCase();
  const match = views.find(([rule]) => rule.test(text));
  const view = match
    ? match[1]
    : engine === "unity"
      ? unityViews.at(-2)[1]
      : unrealViews.at(-1)[1];
  return {
    image: view.image ?? photo(engine, view.shot),
    highlight: view.boxes.map(([label, box]) => ({ label, box: pct(box) })),
  };
}

/* ---------- ① pictures: glossary terms, courses, chapter sections ---------- */
const u = (shot) => photo("unity", shot);
const r = (shot) => photo("unreal", shot);

export const termPhotos = {
  attack: u("audio-mixer"),
  authority: r("level-crate"),
  boolean: r("blueprint-variable"),
  build: u("build-profiles"),
  clip: u("inspector-audio-clip"),
  condition: r("event-graph"),
  contrast: r("material-editor"),
  "core-loop": r("play-output-log"),
  credits: r("widget-designer"),
  "difficulty-curve": r("curve-editor"),
  ducking: u("audio-mixer"),
  feedback: u("scene-particles"),
  "frame-time": u("profiler"),
  "game-jam": r("project-browser"),
  "game-loop": u("play-game-console"),
  graybox: r("level-place-actors"),
  keyframe: u("animation"),
  landmark: r("level-crate"),
  latency: r("session-frontend"),
  loop: r("event-graph"),
  mechanic: u("inspector-script"),
  method: u("code-editor"),
  milestone: u("project-settings-player"),
  mix: u("audio-mixer"),
  node: r("event-graph"),
  "object-pool": u("scene-coin"),
  palette: u("tile-palette"),
  particle: r("niagara"),
  playtest: r("play-output-log"),
  prefab: u("inspector-coin-prefab"),
  prototype: r("level-place-actors"),
  raycast: r("event-graph"),
  regression: u("test-runner"),
  replication: r("level-crate"),
  "safe-area": u("device-simulator"),
  scene: u("main-ground"),
  shader: u("shader-graph"),
  signal: r("blueprint-variable"),
  silhouette: r("play-output-log"),
  "texture-atlas": u("inspector-sprite-atlas"),
  trigger: r("level-place-actors"),
  "uv-coordinates": r("material-editor"),
  variable: r("blueprint-variable"),
};

// Course results. Godot 4 Fundamentals keeps its drawing: Godot was not captured.
export const coursePhotos = {
  "unity-2d-starter-path": u("play-game-console"),
  "unreal-engine-5-blueprints": r("event-graph"),
  "game-design-basics": r("level-place-actors"),
  "2d-game-art-animation": u("animation"),
  "publishing-monetization": u("build-profiles"),
  "c-for-game-developers": u("code-editor"),
  "intro-to-pixel-art": u("inspector-import"),
  "game-audio-basics": u("audio-mixer"),
  "level-design-101": r("level-place-actors"),
  "your-first-game-jam": r("project-browser"),
  "unity-3d-third-person-game": r("play-output-log"),
  "shaders-vfx": r("material-editor"),
  "enemy-ai-behavior-trees": r("behavior-tree"),
  "multiplayer-basics": r("level-crate"),
  "mobile-game-development": u("device-simulator"),
  "ui-ux-for-games": r("widget-designer"),
  "optimization-performance": u("profiler"),
  "building-a-game-dev-portfolio": u("project-settings-player"),
  "puzzle-game-design": r("event-graph"),
  "roguelike-dungeons": u("tile-palette"),
  "boss-battle-design": r("ai-controller"),
  "inventory-crafting": r("widget-designer"),
  "tilemaps-world-building": r("tile-map-editor"),
};

export const chapterPhotos = {
  cover: { "2d": u("play-game-console"), "3d": r("play-output-log") },
  "2d-1": u("play-game-console"),
  "2d-2": u("main-ground"),
  "2d-3": u("inspector-script"),
  "2d-5": u("scene-coin"),
  "2d-6": r("ai-controller"),
  "2d-7": u("audio-mixer"),
  "2d-8": u("build-profiles"),
  "3d-1": r("play-output-log"),
  "3d-2": r("material-editor"),
  "3d-3": r("blueprint-crate"),
  "3d-4": r("level-crate"),
  "3d-5": r("level-place-actors"),
  "3d-6": r("behavior-tree"),
  "3d-7": r("widget-designer"),
  "3d-8": r("platforms-menu"),
};
