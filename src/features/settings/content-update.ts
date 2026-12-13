export type ContentSnapshot = {
  version: number;
  files: ReadonlyMap<string, { hash: string; bytes: ArrayBuffer }>;
};

export async function stageContentUpdate(
  root: URL,
  current: ContentSnapshot,
  request: typeof fetch = fetch,
): Promise<ContentSnapshot> {
  const download = async (path: string) => {
    const response = await request(new URL(path, root), {
      cache: "no-cache",
      credentials: "omit",
      redirect: "error",
    });
    if (!response.ok) throw Error("Could not download " + path);
    return response;
  };
  const { version, sha256 } = await (
    await download("content/manifest.json")
  ).json();
  if (
    !Number.isSafeInteger(version) ||
    version < 1 ||
    !sha256 ||
    typeof sha256 !== "object" ||
    Array.isArray(sha256)
  ) {
    throw Error("Invalid content manifest.");
  }
  if (version <= current.version) return current;
  const entries = Object.entries(sha256);
  if (
    !entries.length ||
    entries.some(
      ([path, hash]) =>
        !/^content\/(?:[\w-]+\/)*[\w-]+\.(?:json|png|webp|jpg)$/.test(path) ||
        path === "content/manifest.json" ||
        typeof hash !== "string" ||
        !/^[a-f0-9]{64}$/.test(hash),
    )
  ) {
    throw Error("Invalid content file or checksum.");
  }
  const files = new Map<string, { hash: string; bytes: ArrayBuffer }>();
  for (const [path, value] of entries) {
    const hash = value as string;
    const cached = current.files.get(path);
    if (cached?.hash === hash) {
      files.set(path, cached);
      continue;
    }
    const bytes = await (await download(path)).arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const actual = Array.from(digest, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    if (actual !== hash) throw Error("Checksum mismatch for " + path);
    files.set(path, { hash, bytes });
  }
  return { version, files };
}
