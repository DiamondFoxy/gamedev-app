import { expect, it } from "vitest";
import { androidRelease } from "./android-release";

it("links only to the signed universal APK name on the stable GitHub release", () => {
  const url =
    "https://github.com/DiamondFoxy/gamedev-releases/releases/download/v0.9.0/app_0.9.0.apk";
  const base = { draft: false, prerelease: false, tag_name: "v0.9.0" };
  const asset = { name: "app_0.9.0.apk", browser_download_url: url };
  expect(androidRelease({ ...base, assets: [asset] })).toEqual({
    version: "0.9.0",
    url,
  });
  expect(
    androidRelease({ ...base, assets: [asset], prerelease: true }),
  ).toBeUndefined();
  expect(
    androidRelease({
      ...base,
      assets: [{ ...asset, name: "app_0.9.0-debug.apk" }],
    }),
  ).toBeUndefined();
  expect(
    androidRelease({
      ...base,
      assets: [
        { ...asset, browser_download_url: "https://example.com/app.apk" },
      ],
    }),
  ).toBeUndefined();
});
