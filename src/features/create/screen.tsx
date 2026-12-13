import { useEffect, useRef, useState } from "react";
import { Background, Controls, ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { strToU8, zipSync } from "fflate";
import { Link } from "react-router-dom";
import { useSession } from "../account/session";
import {
  actions,
  events,
  makeGame,
  runGame,
  templates,
  validWire,
} from "./game";
import type { Block, Game } from "./game";
import { studioAssets } from "./assets";
import { formatPrice } from "../account/settings-data";
import "./studio.css";

function download(name: string, file: Blob) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function GamePreview({
  game,
  playing,
}: {
  game: Game;
  playing: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    return runGame(canvas, playing ? game : { ...game, wires: [] });
  }, [game, playing]);
  const sendKey = (type: string, key: string) =>
    ref.current?.dispatchEvent(new KeyboardEvent(type, { key }));
  return (
    <>
      <canvas
        ref={ref}
        width={400}
        height={220}
        tabIndex={0}
        aria-label="Game scene"
      />
      {playing && game.template !== "Clicker" && (
        <div className="studio-tools">
          {(game.template === "Platformer"
            ? [
                ["Left", "ArrowLeft"],
                ["Right", "ArrowRight"],
                ["Jump", " "],
              ]
            : [
                ["Left", "ArrowLeft"],
                ["Right", "ArrowRight"],
                ["Up", "ArrowUp"],
                ["Down", "ArrowDown"],
              ]
          ).map(([label, key]) => (
            <button
              className="button"
              key={key}
              onPointerDown={(event) => {
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                sendKey("keydown", key);
              }}
              onLostPointerCapture={() => sendKey("keyup", key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function CreateScreen({ paid }: { paid: boolean }) {
  const owner = useSession((state) => state.user?.id);
  return (
    <ProjectStudio
      key={owner ?? "guest"}
      storageKey={"studio-projects:" + (owner ?? "guest")}
      paid={paid}
    />
  );
}

export function CommunityStore() {
  const [message, setMessage] = useState("");
  const listings = [
    {
      name: "Forest tiles",
      price: 1.25,
      description: "Ground colors for a woodland level.",
    },
    {
      name: "Treasure icons",
      price: 0.75,
      description: "Coins and gems for pickups and rewards.",
    },
    {
      name: "Arcade gems",
      price: 1.5,
      description: "Bright pickups for a score challenge.",
    },
  ];
  return (
    <div className="stack">
      <header className="page-heading">
        <div>
          <h1>Community store</h1>
          <p>Demo marketplace · purchases are simulated.</p>
        </div>
      </header>
      <p>Creators earn 85%, platform fee 15%.</p>
      <div className="studio-tools">
        {listings.map((listing) => (
          <article className="card stack" key={listing.name}>
            <h2>{listing.name}</h2>
            <p>{listing.description}</p>
            <button
              className="button"
              onClick={() =>
                setMessage("Demo purchase completed for " + listing.name + ".")
              }
            >
              Try demo purchase · {formatPrice(listing.price, "BHD")}
            </button>
          </article>
        ))}
      </div>
      <p role="status">{message}</p>
      <Link to="/create">Back to Create</Link>
    </div>
  );
}

function ProjectStudio({
  storageKey,
  paid,
}: {
  storageKey: string;
  paid: boolean;
}) {
  const [projects, setProjects] = useState<Game[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    } catch {
      return [];
    }
  });
  const [active, setActive] = useState("");
  const [playing, setPlaying] = useState(false);
  const [selection, setSelection] = useState("");
  const [block, setBlock] = useState<Block>("On Collision");
  const [message, setMessage] = useState("");
  const [past, setPast] = useState<Game[]>([]);
  const [future, setFuture] = useState<Game[]>([]);
  const game = projects.find((project) => project.id === active);
  const selected = game?.nodes.find((node) => node.id === selection);
  const atLimit = !paid && projects.length >= 2;

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(projects));
    } catch {
      setMessage("Your browser could not save these projects.");
    }
  }, [projects, storageKey]);

  const open = (id: string) => {
    setActive(id);
    setSelection("");
    setPlaying(false);
    setPast([]);
    setFuture([]);
    setMessage("");
  };
  const replace = (next: Game) =>
    setProjects((list) =>
      list.map((item) => (item.id === next.id ? next : item)),
    );
  const edit = (next: Game) => {
    if (!game) return;
    setPast((history) => [...history.slice(-49), game]);
    setFuture([]);
    replace(next);
  };
  const add = (project: Game) => {
    setProjects((list) => [...list, project]);
    open(project.id);
  };

  if (!game)
    return (
      <div className="stack">
        <header className="page-heading">
          <div>
            <h1>Create</h1>
            <p>Build your first game without writing code.</p>
          </div>
        </header>
        <h2>New project</h2>
        <Link to="/create/store">Community store</Link>
        <div className="studio-tools">
          {templates.map((template) => (
            <button
              className="button primary"
              key={template}
              disabled={atLimit}
              onClick={() => add(makeGame(template))}
            >
              {template}
            </button>
          ))}
        </div>
        {atLimit && (
          <p>
            Free includes two projects.{" "}
            <Link to="/pro">Explore Creator Tier</Link> for unlimited projects.
          </p>
        )}
        <label>
          Import project{" "}
          <input
            type="file"
            accept=".gdproj"
            disabled={atLimit}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 1_000_000) throw Error();
                const data = JSON.parse(await file.text());
                if (!validProject(data)) throw Error();
                add({ ...data, id: crypto.randomUUID() });
              } catch {
                setMessage("Choose a valid .gdproj file under 1 MB.");
              }
            }}
          />
        </label>
        <h2>Your projects</h2>
        <div className="studio-tools">
          {projects.map((project) => (
            <button
              className="button"
              key={project.id}
              onClick={() => open(project.id)}
            >
              {project.name}
            </button>
          ))}
        </div>
        <p role="status">{message}</p>
      </div>
    );

  const library = paid ? studioAssets : studioAssets.slice(0, 10);
  const placeAsset = (
    asset: (typeof studioAssets)[number],
    x: number,
    y: number,
  ) =>
    edit({
      ...game,
      coins: [...game.coins, { x, y, color: asset.color, kind: asset.kind }],
    });
  return (
    <div className="stack">
      <header className="page-heading">
        <div>
          <h1>{game.name}</h1>
          <p>Connect an event to an action to change how your game plays.</p>
        </div>
      </header>
      <div className="studio-tools">
        <button className="button" onClick={() => open("")}>
          Projects
        </button>
        <button
          className="button primary"
          onClick={() => setPlaying((value) => !value)}
        >
          {playing ? "Stop" : "Play"}
        </button>
        <button
          className="button"
          disabled={!past.length}
          onClick={() => {
            replace(past[past.length - 1]);
            setPast(past.slice(0, -1));
            setFuture([game, ...future]);
          }}
        >
          Undo
        </button>
        <button
          className="button"
          disabled={!future.length}
          onClick={() => {
            replace(future[0]);
            setFuture(future.slice(1));
            setPast([...past, game]);
          }}
        >
          Redo
        </button>
        <button
          className="button"
          onClick={() =>
            download("game.gdproj", new Blob([JSON.stringify(game)]))
          }
        >
          Export project
        </button>
        <button
          className="button"
          onClick={() => {
            const data = JSON.stringify(game).replaceAll("<", "\\u003c");
            const html =
              '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>My game</title><canvas width="400" height="220" tabindex="0" style="max-width:100%" aria-label="Game scene"></canvas><script>(' +
              runGame.toString() +
              ')(document.querySelector("canvas"),' +
              data +
              ");</script>";
            const bytes = zipSync({ "index.html": strToU8(html) });
            download(
              "game-web.zip",
              new Blob([new Uint8Array(bytes)], { type: "application/zip" }),
            );
          }}
        >
          Export to Web
        </button>
        {paid ? (
          <button
            className="button"
            onClick={() =>
              setMessage(
                "Desktop and mobile export preview: export to Web, extract the ZIP, and package the HTML with a platform wrapper.",
              )
            }
          >
            Export to PC / Mobile
          </button>
        ) : (
          <Link className="button" to="/pro">
            PC / Mobile export · Creator Tier
          </Link>
        )}
      </div>
      <div className="studio-workspace">
        <aside className="card stack">
          <h2>Assets</h2>
          <small>Royalty-free for your games</small>
          <div className="studio-asset-list">
            {library.map((asset) => (
              <button
                className="button"
                key={asset.id}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "copy";
                  event.dataTransfer.setData(
                    "application/x-gamedev-asset",
                    asset.id,
                  );
                }}
                onClick={() =>
                  placeAsset(asset, 90 + ((game.coins.length * 32) % 290), 186)
                }
              >
                <span aria-hidden="true" style={{ color: asset.color }}>
                  ◆{" "}
                </span>
                Add {asset.name.toLowerCase()}
              </button>
            ))}
          </div>
        </aside>
        <section
          aria-label="Scene preview"
          className="studio-preview"
          onDragOver={(event) => {
            if (
              event.dataTransfer.types.includes("application/x-gamedev-asset")
            )
              event.preventDefault();
          }}
          onDrop={(event) => {
            const asset = library.find(
              (entry) =>
                entry.id ===
                event.dataTransfer.getData("application/x-gamedev-asset"),
            );
            const canvas = event.currentTarget.querySelector("canvas");
            if (!asset || !canvas) return;
            event.preventDefault();
            const area = canvas.getBoundingClientRect();
            const x = ((event.clientX - area.left) / area.width) * 400;
            const y = ((event.clientY - area.top) / area.height) * 220;
            if (x >= 0 && x <= 400 && y >= 0 && y <= 220)
              placeAsset(asset, x, y);
          }}
        >
          <GamePreview game={game} playing={playing} />
        </section>
        <aside className="card stack">
          <h2>Inspector</h2>
          <label>
            Project name{" "}
            <input
              value={game.name}
              maxLength={80}
              onChange={(event) => edit({ ...game, name: event.target.value })}
            />
          </label>
          {selected && (
            <label>
              {selected.block === "Jump"
                ? "Jump height"
                : selected.block + " value"}
              <input
                type="number"
                value={selected.value}
                onChange={(event) =>
                  edit({
                    ...game,
                    nodes: game.nodes.map((node) =>
                      node.id === selected.id
                        ? { ...node, value: Number(event.target.value) }
                        : node,
                    ),
                  })
                }
              />
            </label>
          )}
          <h2>Companion</h2>
          <button
            className="button"
            onClick={() =>
              setMessage(
                !game.nodes.some((node) => node.block === "On Start")
                  ? "This graph has no On Start event. Add one if the game needs to set gravity or other starting values."
                  : game.nodes.some(
                        (node) =>
                          node.block === "Move" &&
                          !game.wires.some((wire) => wire.target === node.id),
                      )
                    ? "Connect the Move node to an event."
                    : "The graph has no obvious wiring problems. Press Play and focus the game scene to test keyboard input.",
              )
            }
          >
            Why doesn't my game work?
          </button>
        </aside>
      </div>
      <div className="studio-tools">
        <label>
          Node{" "}
          <select
            value={block}
            onChange={(event) => setBlock(event.target.value as Block)}
          >
            {[...events, ...actions].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <button
          className="button"
          onClick={() => {
            const id = crypto.randomUUID();
            edit({
              ...game,
              nodes: [
                ...game.nodes,
                {
                  id,
                  x: events.includes(block) ? 0 : 230,
                  y: game.nodes.length * 50,
                  block,
                  value: block === "Jump" ? 310 : 1,
                },
              ],
            });
            setSelection(id);
          }}
        >
          Add node
        </button>
        <button
          className="button"
          disabled={!selected}
          onClick={() =>
            edit({
              ...game,
              nodes: game.nodes.filter((node) => node.id !== selection),
              wires: game.wires.filter(
                (wire) =>
                  wire.source !== selection && wire.target !== selection,
              ),
            })
          }
        >
          Remove selected node
        </button>
      </div>
      <p role="status">{message}</p>
      <div className="studio-graph" aria-label="Node graph">
        <ReactFlow
          key={game.id}
          colorMode="dark"
          nodes={game.nodes.map((node) => ({
            id: node.id,
            type: events.includes(node.block) ? "input" : "output",
            position: { x: node.x, y: node.y },
            data: { label: node.block },
            selected: node.id === selection,
          }))}
          edges={game.wires.map((wire) => ({
            ...wire,
            id: wire.source + ":" + wire.target,
          }))}
          onNodeClick={(_, node) => setSelection(node.id)}
          onNodeDragStop={(_, moved) =>
            edit({
              ...game,
              nodes: game.nodes.map((node) =>
                node.id === moved.id ? { ...node, ...moved.position } : node,
              ),
            })
          }
          isValidConnection={(wire) => validWire(game, wire)}
          onConnect={(wire) => {
            if (validWire(game, wire)) {
              edit({
                ...game,
                wires: [
                  ...game.wires,
                  { source: wire.source, target: wire.target },
                ],
              });
              setMessage("");
            }
          }}
          onConnectEnd={(_, state) => {
            if (state.toHandle && !state.isValid)
              setMessage(
                "Connect an event output to an action input. Each pair can connect once.",
              );
          }}
          onEdgesDelete={(edges) =>
            edit({
              ...game,
              wires: game.wires.filter(
                (wire) =>
                  !edges.some(
                    (edge) =>
                      edge.source === wire.source &&
                      edge.target === wire.target,
                  ),
              ),
            })
          }
          nodesConnectable
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}

function validProject(value: unknown): value is Game {
  if (!value || typeof value !== "object") return false;
  const game = value as Game;
  const point = (entry: { x: number; y: number }) =>
    entry && Number.isFinite(entry.x) && Number.isFinite(entry.y);
  return (
    typeof game.name === "string" &&
    game.name.length <= 80 &&
    templates.includes(game.template) &&
    Array.isArray(game.nodes) &&
    game.nodes.every(
      (node) =>
        point(node) &&
        typeof node.id === "string" &&
        Number.isFinite(node.value) &&
        [...events, ...actions].includes(node.block),
    ) &&
    new Set(game.nodes.map((node) => node.id)).size === game.nodes.length &&
    Array.isArray(game.coins) &&
    game.coins.every(point) &&
    Array.isArray(game.wires) &&
    game.wires.every(
      (wire, index) =>
        wire && validWire({ ...game, wires: game.wires.slice(0, index) }, wire),
    )
  );
}
