export const androidReleaseApi =
  "https://api.github.com/repos/DiamondFoxy/gamedev-releases/releases/latest";
const downloads =
  "https://github.com/DiamondFoxy/gamedev-releases/releases/download/";

export function stableRelease(data: unknown) {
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
  return { version: release.tag_name.slice(1), assets: release.assets };
}

export function androidRelease(data: unknown) {
  const release = stableRelease(data);
  if (!release) return undefined;
  const { version } = release;
  const name = "app_" + version + ".apk";
  const url = downloads + "v" + version + "/" + name;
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
