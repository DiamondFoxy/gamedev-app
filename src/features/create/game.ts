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
  | "Show Text";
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
];
export type GameNode = {
  id: string;
  x: number;
  y: number;
  block: Block;
  value: number;
};
export type Wire = { source: string; target: string };
export type Game = {
  id: string;
  name: string;
  template: Template;
  nodes: GameNode[];
  wires: Wire[];
  coins: {
    x: number;
    y: number;
    color?: string;
    kind?: "Coin" | "Gem" | "Tile";
  }[];
};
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
  return (
    !!source &&
    !!target &&
    events.includes(source.block) &&
    actions.includes(target.block) &&
    !game.wires.some(
      (entry) => entry.source === wire.source && entry.target === wire.target,
    )
  );
}

// This function is also serialized for the standalone Web export.
export function runGame(canvas: HTMLCanvasElement, game: Game) {
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const keys = new Set<string>();
  const coins = game.coins.map((coin) => ({ ...coin, collected: false }));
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
  const trigger = (event: string, delta = 0, key = "", sourceId?: string) => {
    for (const wire of game.wires) {
      const source = game.nodes.find((node) => node.id === wire.source);
      const target = game.nodes.find((node) => node.id === wire.target);
      if (
        source?.block !== event ||
        !target ||
        (sourceId && source.id !== sourceId)
      )
        continue;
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
          if (grounded && key === " ") {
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
          message = "Event fired";
          break;
      }
    }
  };
  const down = (event: KeyboardEvent) => {
    if (event.key.startsWith("Arrow") || event.key === " ")
      event.preventDefault();
    if (!event.repeat) trigger("On Key Pressed", 0, event.key);
    keys.add(event.key);
  };
  const up = (event: KeyboardEvent) => keys.delete(event.key);
  const blur = () => keys.clear();
  const click = () => {
    canvas.focus();
    trigger("On Click");
  };
  canvas.addEventListener("keydown", down);
  canvas.addEventListener("keyup", up);
  canvas.addEventListener("blur", blur);
  canvas.addEventListener("click", click);
  trigger("On Start");
  const intervals = game.nodes
    .filter((node) => node.block === "Every X Seconds")
    .map((node) => ({
      node,
      next: previous + Math.max(0.25, node.value) * 1000,
    }));
  const draw = (now: number) => {
    const delta = Math.min((now - previous) / 1000, 0.04);
    previous = now;
    if (keys.size) trigger("On Key Pressed", delta);
    for (const timer of intervals) {
      if (now < timer.next) continue;
      timer.next = now + Math.max(0.25, timer.node.value) * 1000;
      trigger("Every X Seconds", 0, "", timer.node.id);
    }
    velocity += gravity * delta;
    y += velocity * delta;
    if (gravity && y >= 186) {
      y = 186;
      velocity = 0;
      grounded = true;
    }
    x = Math.max(12, Math.min(388, x));
    y = Math.max(12, Math.min(202, y));
    for (const coin of coins) {
      if (
        collider &&
        coin.kind !== "Tile" &&
        !coin.collected &&
        Math.hypot(coin.x - x, coin.y - y) < 21
      ) {
        coin.collected = true;
        trigger("On Collision");
      }
    }
    context.fillStyle = "#181825";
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
    if (game.template !== "Clicker") context.fillRect(x - 12, y - 12, 24, 24);
    context.font = "16px system-ui";
    context.fillText("Score: " + score, 15, 25);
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
    canvas.removeEventListener("keydown", down);
    canvas.removeEventListener("keyup", up);
    canvas.removeEventListener("blur", blur);
    canvas.removeEventListener("click", click);
  };
}
