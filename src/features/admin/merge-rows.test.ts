import { describe, expect, it } from "vitest";
import { mergeRows } from "./local-data";

describe("mergeRows", () => {
  it("lets a patch change a picture but never blank one", () => {
    const rows = [
      { id: "a", cover: "/learning/photo/unity/main-ground.jpg", title: "A" },
    ];
    expect(mergeRows(rows, { a: { cover: "", title: "B" } })).toEqual([
      { id: "a", cover: "/learning/photo/unity/main-ground.jpg", title: "B" },
    ]);
    expect(mergeRows(rows, { a: { cover: "/new.jpg" } })[0].cover).toBe(
      "/new.jpg",
    );
  });
});
