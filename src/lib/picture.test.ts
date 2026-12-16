import { describe, expect, it } from "vitest";
import { FEED_MEDIA, localPicture } from "./picture";

describe("localPicture", () => {
  it("uses the built-in copy of a picture the feed hosts on the web", () => {
    expect(localPicture(FEED_MEDIA + "photo/unity/main-ground.jpg")).toBe(
      "/learning/photo/unity/main-ground.jpg",
    );
  });
  it("leaves other pictures alone", () => {
    expect(localPicture("/learning/art/reward-trial.svg")).toBe(
      "/learning/art/reward-trial.svg",
    );
    expect(localPicture("https://example.com/a.png")).toBe(
      "https://example.com/a.png",
    );
    expect(localPicture(undefined)).toBeUndefined();
  });
});
