import { expect, test } from "vitest";
import { makeGame, validWire, type GameNode } from "./game";

test("graph accepts a logic chain and blocks event inputs, duplicates and loops", () => {
  const game = makeGame("Clicker");
  const logicNodes: GameNode[] = [
    { id: "logic-1", block: "Compare", value: 1, x: 0, y: 0 },
    { id: "logic-2", block: "If", value: 1, x: 0, y: 0 },
  ];
  game.nodes.push(...logicNodes);
  const edges = [
    { source: "event-0", target: "logic-1" },
    { source: "logic-1", target: "logic-2" },
    { source: "logic-2", target: "action-0" },
  ];
  for (const edge of edges) {
    expect(validWire(game, edge)).toBe(true);
    game.wires.push(edge);
  }
  expect(validWire(game, edges[0])).toBe(false);
  expect(validWire(game, { source: "logic-2", target: "logic-1" })).toBe(false);
  expect(validWire(game, { source: "logic-2", target: "event-0" })).toBe(false);
});
