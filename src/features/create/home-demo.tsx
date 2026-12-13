import { useEffect, useRef, useState } from "react";
import { makeGame, runGame } from "./game";

export default function HomeDemo() {
  const [height, setHeight] = useState(310);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const scene = canvas.current;
    if (!scene) return;
    const game = makeGame("Platformer");
    game.nodes = game.nodes.map((node) =>
      node.block === "Jump" ? { ...node, value: height } : node,
    );
    return runGame(scene, game);
  }, [height]);
  return (
    <div className="stack">
      <canvas
        ref={canvas}
        tabIndex={0}
        width={400}
        height={220}
        style={{ maxWidth: "100%", height: "auto" }}
        aria-label="Platformer demo"
      />
      <label>
        Try it: change the jump height{" "}
        <input
          type="range"
          min={140}
          max={410}
          value={height}
          onChange={(event) => setHeight(Number(event.target.value))}
        />
      </label>
      <button
        className="button"
        onClick={() =>
          canvas.current?.dispatchEvent(
            new KeyboardEvent("keydown", { key: " " }),
          )
        }
      >
        Test jump
      </button>
    </div>
  );
}
