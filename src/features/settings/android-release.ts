export const androidReleaseApi =
  "https://api.github.com/repos/DiamondFoxy/gamedev-app/releases/latest";
const downloads =
  "https://github.com/DiamondFoxy/gamedev-app/releases/download/";

export function androidRelease(data: unknown) {
  if (!data || typeof data !== "object") return undefined;
  const release = data as Record<string, unknown>;
  if (
    release.prerelease !== false ||
    release.draft !== false ||
    typeof release.tag_name !== "string" ||
    !/^v\d+\.\d+\.\d+$/.test(release.tag_name) ||
    !Array.isArray(release.assets)
  )
    return undefined;
  const version = release.tag_name.slice(1);
  const name = "app_" + version + ".apk";
  const url = downloads + release.tag_name + "/" + name;
  return release.assets.some(
    (asset: unknown) =>
      asset &&
      typeof asset === "object" &&
      "name" in asset &&
      asset.name === name &&
      "browser_download_url" in asset &&
      asset.browser_download_url === url,
  )
    ? { version, url }
    : undefined;
}
