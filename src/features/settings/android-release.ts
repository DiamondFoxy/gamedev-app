export const androidReleaseApi =
  "https://api.github.com/repos/DiamondFoxy/gamedev-releases/releases/latest";
const downloads =
  "https://github.com/DiamondFoxy/gamedev-releases/releases/download/";
export const updateMetadataUrl =
  "https://github.com/DiamondFoxy/gamedev-releases/releases/latest/download/update.json";

export function releaseMetadata(data: unknown, kind: "deb" | "apk") {
  if (!data || typeof data !== "object") return undefined;
  const feed = data as Record<string, unknown>;
  const version = feed.version;
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version))
    return undefined;
  if (!feed.downloads || typeof feed.downloads !== "object") return undefined;
  const entries = feed.downloads as Record<string, unknown>;
  const names =
    kind === "apk"
      ? { android: `app_${version}.apk` }
      : {
          "debian-x86_64": `app_${version}_amd64.deb`,
          "debian-aarch64": `app_${version}_arm64.deb`,
        };
  const valid = Object.entries(names).every(([key, filename]) => {
    const entry = entries[key];
    if (!entry || typeof entry !== "object") return false;
    const asset = entry as Record<string, unknown>;
    return (
      asset.url === downloads + "v" + version + "/" + filename &&
      typeof asset.sha256 === "string" &&
      /^[\da-f]{64}$/.test(asset.sha256)
    );
  });
  return valid
    ? { version, notes: typeof feed.notes === "string" ? feed.notes : "" }
    : undefined;
}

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
