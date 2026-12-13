import { synthesize } from "./assets";

export type Template = "Platformer" | "Top-down collector" | "Clicker";
export type Block =
  | "On Start"
  | "On Key Pressed"
  | "On Collision"
  | "Every X Seconds"
  | "On Click"
  | "Move"
  | "Jump"
  | "Add Score"
  | "Gravity"
  | "Collider"
  | "Show Text"
  | "Set Velocity"
  | "Spawn"
  | "Destroy"
  | "Play Sound"
  | "Change Scene"
  | "If"
  | "Compare"
  | "And / Or"
  | "Random"
  | "Get Variable"
  | "Set Variable"
  | "Timer"
  | "Bounce"
  | "Score Label"
  | "Health Bar"
  | "Button"
  | "Game Over Screen";
export const events: Block[] = [
  "On Start",
  "On Key Pressed",
  "On Collision",
  "Every X Seconds",
  "On Click",
];
export const actions: Block[] = [
  "Move",
  "Jump",
  "Add Score",
  "Gravity",
  "Collider",
  "Show Text",
  "Set Velocity",
  "Spawn",
  "Destroy",
  "Play Sound",
  "Change Scene",
  "Bounce",
  "Score Label",
  "Health Bar",
  "Button",
  "Game Over Screen",
];
export const logic: Block[] = [
  "If",
  "Compare",
  "And / Or",
  "Random",
  "Get Variable",
  "Set Variable",
  "Timer",
];
export const blocks = [...events, ...actions, ...logic];
export type GameNode = {
  id: string;
  x: number;
  y: number;
  block: Block;
  value: number;
  text?: string;
  sound?: number[];
};
export type Wire = { source: string; target: string };
export type Game = {
  id: string;
  name: string;
  template: Template;
  sceneId?: string;
  sceneName?: string;
  scenes?: Scene[];
  nodes: GameNode[];
  wires: Wire[];
  sprite?: string[];
  coins: {
    x: number;
    y: number;
    color?: string;
    kind?: "Coin" | "Gem" | "Tile";
  }[];
};
export type Scene = Pick<Game, "nodes" | "wires" | "coins" | "sprite"> & {
  id: string;
  name: string;
};

export function currentScene(game: Game): Scene {
  return {
    id: game.sceneId ?? "main",
    name: game.sceneName ?? "Main",
    nodes: game.nodes,
    wires: game.wires,
    coins: game.coins,
    sprite: game.sprite,
  };
}

export function selectScene(
  game: Game,
  scene: Scene,
  others: Scene[] = [...(game.scenes ?? []), currentScene(game)],
) {
  return {
    ...game,
    sceneId: scene.id,
    sceneName: scene.name,
    nodes: scene.nodes,
    wires: scene.wires,
    coins: scene.coins,
    sprite: scene.sprite,
    scenes: others.filter((entry) => entry.id !== scene.id),
  };
}
export const templates: Template[] = [
  "Platformer",
  "Top-down collector",
  "Clicker",
];

export function makeGame(template: Template): Game {
  const pairs: [Block, Block, number][] =
    template === "Platformer"
      ? [
          ["On Start", "Gravity", 700],
          ["On Key Pressed", "Move", 150],
          ["On Key Pressed", "Jump", 310],
          ["On Collision", "Add Score", 1],
        ]
      : template === "Top-down collector"
        ? [
            ["On Key Pressed", "Move", 150],
            ["On Collision", "Add Score", 1],
          ]
        : [["On Click", "Add Score", 1]];
  return {
    id: crypto.randomUUID(),
    name: template,
    template,
    nodes: pairs.flatMap(([event, action, value], index) => [
      { id: "event-" + index, x: 0, y: index * 85, block: event, value: 1 },
      { id: "action-" + index, x: 230, y: index * 85, block: action, value },
    ]),
    wires: pairs.map((_, index) => ({
      source: "event-" + index,
      target: "action-" + index,
    })),
    coins:
      template === "Clicker"
        ? []
        : [
            { x: 180, y: 186 },
            { x: 285, y: 186 },
          ],
  };
}

export function validWire(game: Game, wire: Wire) {
  const source = game.nodes.find((node) => node.id === wire.source);
  const target = game.nodes.find((node) => node.id === wire.target);
  const visited = new Set<string>();
  const reachesSource = (id: string): boolean => {
    if (id === wire.source) return true;
    if (visited.has(id)) return false;
    visited.add(id);
    return game.wires.some(
      (edge) => edge.source === id && reachesSource(edge.target),
    );
  };
  return (
    !!source &&
    !!target &&
    (events.includes(source.block) ||
      logic.includes(source.block) ||
      source.block === "Button") &&
    !events.includes(target.block) &&
    !reachesSource(target.id) &&
    !game.wires.some(
      (entry) => entry.source === wire.source && entry.target === wire.target,
    )
  );
}

// This function is also serialized for the standalone Web export.
export function runGame(
  canvas: HTMLCanvasElement,
  game: Game,
  synth = synthesize,
) {
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const keys = new Set<string>();
  const sceneCatalog = new Map(
    (game.scenes ?? []).map((scene) => [scene.id, scene]),
  );
  const initialScene = {
    id: game.sceneId ?? "main",
    name: game.sceneName ?? "Main",
    nodes: game.nodes,
    coins: game.coins,
    wires: game.wires,
    sprite: game.sprite,
  };
  sceneCatalog.set(initialScene.id, initialScene);
  let scene: Scene = initialScene;
  let pendingScene: string | undefined;
  let coins = scene.coins.map((coin) => ({ ...coin, collected: false }));
  const nodes = new Map<string, GameNode>();
  const links = new Map<string, string[]>();
  const indexScene = () => {
    nodes.clear();
    links.clear();
    for (const node of scene.nodes) nodes.set(node.id, node);
    for (const { source, target } of scene.wires)
      links.set(source, [...(links.get(source) ?? []), target]);
  };
  indexScene();
  const variables = new Map<string, number>();
  const scheduled = new Set<ReturnType<typeof setTimeout>>();
  let audio: AudioContext | undefined;
  let bounce = 0,
    health: number | undefined,
    hasButton = false,
    gameOver = false,
    showScore = true,
    alternate = false;
  let score = 0,
    gravity = 0,
    speed = 0,
    velocity = 0,
    x = 45,
    y = 186;
  let grounded = true,
    collider = true,
    message = "",
    frame = 0;
  let previous = performance.now();
  const playSound = (notes: number[]) => {
    if (typeof AudioContext === "undefined") return;
    audio ??= new AudioContext();
    void synth(audio, notes).catch(() => undefined);
  };
  const execute = (
    targets: string[],
    delta: number,
    key: string,
    value = 0,
    seen = new Set<string>(),
  ) => {
    for (const id of targets) {
      const target = nodes.get(id);
      if (!target || seen.has(id)) continue;
      seen.add(id);
      const next = links.get(id) ?? [];
      const name = target.text || "score";
      let output = value;
      if (
        delta &&
        !["Move", "Compare", "If", "And / Or", "Get Variable"].includes(
          target.block,
        )
      ) {
        execute(next, delta, key, output, seen);
        continue;
      }
      switch (target.block) {
        case "Move":
          speed = target.value;
          x +=
            (Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"))) *
            speed *
            delta;
          if (!gravity)
            y +=
              (Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"))) *
              speed *
              delta;
          break;
        case "Jump":
          if (grounded && (key === " " || !key)) {
            velocity = -target.value;
            grounded = false;
          }
          break;
        case "Gravity":
          gravity = target.value;
          break;
        case "Collider":
          collider = target.value !== 0;
          break;
        case "Add Score":
          score += target.value;
          break;
        case "Show Text":
          message = target.text || "Event fired";
          break;
        case "Set Velocity":
          velocity = target.value;
          break;
        case "Spawn":
          if (coins.length < 1000)
            coins.push({
              x: Math.max(14, Math.min(386, target.value)),
              y: 186,
              collected: false,
              kind: "Coin",
            });
          break;
        case "Destroy": {
          const object = coins.find(
            (coin) => !coin.collected && coin.kind !== "Tile",
          );
          if (object) object.collected = true;
          break;
        }
        case "Play Sound":
          playSound(target.sound ?? [target.value]);
          break;
        case "Change Scene":
          if (target.text && sceneCatalog.has(target.text)) {
            pendingScene = target.text;
            continue;
          }
          alternate = target.value !== 0;
          x = 45;
          y = 186;
          velocity = 0;
          break;
        case "Compare":
          output = Number(value >= target.value);
          break;
        case "If":
          if (!value) continue;
          break;
        case "And / Or":
          output = Number(
            target.text?.toLowerCase() === "or"
              ? Boolean(value || target.value)
              : Boolean(value && target.value),
          );
          break;
        case "Random":
          output = Math.floor(Math.random() * Math.max(1, target.value));
          break;
        case "Get Variable":
          output = variables.get(name) ?? 0;
          break;
        case "Set Variable":
          variables.set(name, target.value);
          output = target.value;
          break;
        case "Timer": {
          const timer = setTimeout(
            () => {
              scheduled.delete(timer);
              execute(next, 0, key, output, new Set(seen));
            },
            Math.max(0.05, Math.min(60, target.value)) * 1000,
          );
          scheduled.add(timer);
          continue;
        }
        case "Bounce":
          bounce = Math.max(0, Math.min(1, target.value));
          break;
        case "Score Label":
          showScore = target.value !== 0;
          break;
        case "Health Bar":
          health = Math.max(0, Math.min(100, target.value));
          break;
        case "Button":
          hasButton = true;
          continue;
        case "Game Over Screen":
          gameOver = true;
          message = target.text || "Game over";
          break;
      }
      execute(next, delta, key, output, seen);
    }
  };
  const trigger = (event: string, delta = 0, key = "", sourceId?: string) => {
    if (gameOver) return;
    for (const source of scene.nodes)
      if (source.block === event && (!sourceId || source.id === sourceId))
        execute(links.get(source.id) ?? [], delta, key);
  };
  const down = (event: KeyboardEvent) => {
    if (event.key.startsWith("Arrow") || event.key === " ")
      event.preventDefault();
    if (!event.repeat) trigger("On Key Pressed", 0, event.key);
    keys.add(event.key);
  };
  const up = (event: KeyboardEvent) => keys.delete(event.key);
  const blur = () => keys.clear();
  const click = (event: MouseEvent) => {
    canvas.focus();
    const bounds = canvas.getBoundingClientRect();
    if (
      hasButton &&
      (event.clientX - bounds.left) / bounds.width >= 0.7 &&
      (event.clientY - bounds.top) / bounds.height <= 0.22
    )
      trigger("Button");
    trigger("On Click");
  };
  canvas.addEventListener("keydown", down);
  canvas.addEventListener("keyup", up);
  canvas.addEventListener("blur", blur);
  canvas.addEventListener("click", click);
  trigger("On Start");
  const makeIntervals = () =>
    scene.nodes
      .filter((node) => node.block === "Every X Seconds")
      .map((node) => ({
        node,
        next: previous + Math.max(0.25, node.value) * 1000,
      }));
  let intervals = makeIntervals();
  const draw = (now: number) => {
    const delta = Math.min((now - previous) / 1000, 0.04);
    previous = now;
    if (pendingScene) {
      scene = sceneCatalog.get(pendingScene) ?? scene;
      pendingScene = undefined;
      for (const timer of scheduled) clearTimeout(timer);
      scheduled.clear();
      coins = scene.coins.map((coin) => ({ ...coin, collected: false }));
      x = 45;
      y = 186;
      velocity = 0;
      gravity = 0;
      grounded = true;
      collider = true;
      bounce = 0;
      health = undefined;
      gameOver = false;
      hasButton = false;
      showScore = true;
      message = "";
      alternate = false;
      indexScene();
      intervals = makeIntervals();
      trigger("On Start");
    }
    if (keys.size) trigger("On Key Pressed", delta);
    for (const timer of intervals) {
      if (now < timer.next) continue;
      timer.next = now + Math.max(0.25, timer.node.value) * 1000;
      trigger("Every X Seconds", 0, "", timer.node.id);
    }
    if (!gameOver) {
      velocity += gravity * delta;
      y += velocity * delta;
    }
    if (gravity && y >= 186) {
      y = 186;
      velocity = velocity > 30 ? -velocity * bounce : 0;
      grounded = velocity === 0;
    }
    x = Math.max(12, Math.min(388, x));
    y = Math.max(12, Math.min(202, y));
    for (const coin of coins) {
      if (
        !gameOver &&
        collider &&
        coin.kind !== "Tile" &&
        !coin.collected &&
        Math.hypot(coin.x - x, coin.y - y) < 21
      ) {
        coin.collected = true;
        trigger("On Collision");
      }
    }
    context.fillStyle = alternate ? "#243452" : "#181825";
    context.fillRect(0, 0, 400, 220);
    context.fillStyle = "#33334A";
    context.fillRect(0, 198, 400, 22);
    context.fillStyle = "#FDCB6E";
    for (const coin of coins) {
      if (coin.collected) continue;
      context.fillStyle = coin.color || "#FDCB6E";
      if (coin.kind === "Tile") {
        context.fillRect(coin.x - 12, coin.y - 8, 24, 16);
      } else if (coin.kind === "Gem") {
        context.beginPath();
        context.moveTo(coin.x, coin.y - 9);
        context.lineTo(coin.x + 8, coin.y);
        context.lineTo(coin.x, coin.y + 9);
        context.lineTo(coin.x - 8, coin.y);
        context.fill();
      } else {
        context.beginPath();
        context.arc(coin.x, coin.y, 6, 0, 2 * Math.PI);
        context.fill();
      }
    }
    context.fillStyle = "#00CEC9";
    if (game.template !== "Clicker") {
      if (scene.sprite) {
        for (let pixel = 0; pixel < scene.sprite.length; pixel++) {
          if (!scene.sprite[pixel]) continue;
          context.fillStyle = scene.sprite[pixel];
          context.fillRect(
            x - 12 + (pixel % 8) * 3,
            y - 12 + Math.floor(pixel / 8) * 3,
            3,
            3,
          );
        }
      } else context.fillRect(x - 12, y - 12, 24, 24);
    }
    context.font = "16px system-ui";
    canvas.dataset.score = String(score);
    canvas.dataset.playerY = y.toFixed(1);
    if (showScore) context.fillText("Score: " + score, 15, 25);
    if (health !== undefined) {
      context.fillStyle = "#883f55";
      context.fillRect(15, 62, 100, 8);
      context.fillStyle = "#00cec9";
      context.fillRect(15, 62, health, 8);
    }
    if (hasButton) {
      context.fillStyle = "#c3f36b";
      context.fillRect(280, 0, 120, 48);
      context.fillStyle = "#181825";
      context.fillText("Action", 315, 29);
      context.fillStyle = "#00cec9";
    }
    context.fillText(
      message ||
        (game.template === "Clicker" ? "Click to score" : "Arrow keys to move"),
      15,
      49,
    );
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    for (const timer of scheduled) clearTimeout(timer);
    void audio?.close().catch(() => undefined);
    canvas.removeEventListener("keydown", down);
    canvas.removeEventListener("keyup", up);
    canvas.removeEventListener("blur", blur);
    canvas.removeEventListener("click", click);
  };
}
