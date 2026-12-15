import { create } from "zustand";
import { browserState } from "../../lib/indexed-state";
import { stageContentUpdate, type ContentSnapshot } from "./content-update";
import type { Pack } from "../admin/local-data";

const root = new URL(
  "https://raw.githubusercontent.com/DiamondFoxy/gamedev-content/main/",
);
const key = "verified-public-content";
type Cached = {
  version: number;
  pack: Pack;
  files: [string, string, string][];
};
export const usePublicContent = create<{ version: number; pack?: Pack }>(
  () => ({ version: 0 }),
);
let snapshot: ContentSnapshot = { version: 0, files: new Map() };
const restore = browserState(key)
  .then((saved) => {
    if (!saved) return;
    const value = JSON.parse(saved) as Cached;
    snapshot = {
      version: value.version,
      files: new Map(
        value.files.map(([path, hash, text]) => [
          path,
          { hash, bytes: new TextEncoder().encode(text).buffer },
        ]),
      ),
    };
    usePublicContent.setState({ version: value.version, pack: value.pack });
  })
  .catch(() => undefined);
export async function checkPublicContent() {
  await restore;
  const response = await fetch(new URL("content/manifest.json", root), {
    cache: "no-cache",
    credentials: "omit",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error("The content feed is unavailable.");
  const { version } = await response.json();
  if (!Number.isSafeInteger(version) || version < 1)
    throw Error("Invalid content version.");
  return version > snapshot.version ? (version as number) : undefined;
}
export async function applyPublicContent() {
  await restore;
  const next = await stageContentUpdate(root, snapshot, (input, init) =>
    fetch(input, {
      ...init,
      signal: AbortSignal.timeout(12000),
    }),
  );
  if (next.version <= snapshot.version) return;
  const pack: Pack = {};
  const decoder = new TextDecoder();
  const files: Cached["files"] = [];
  for (const [path, asset] of next.files) {
    if (!path.endsWith(".json")) continue;
    const text = decoder.decode(asset.bytes);
    files.push([path, asset.hash, text]);
    const row: unknown = JSON.parse(text);
    const entry =
      /^content\/(paths|lessons|codelab|chapters)\/([\w-]+)\.json$/.exec(path);
    if (
      entry &&
      row &&
      typeof row === "object" &&
      "id" in row &&
      row.id === entry[2]
    )
      (pack[entry[1] === "codelab" ? "exercises" : entry[1]] ??= {})[entry[2]] =
        row;
    const learning =
      /^content\/learning\/(?:tutorials|chapters|glossary)\/([\w-]+)\.json$/.exec(
        path,
      );
    if (
      learning &&
      row &&
      typeof row === "object" &&
      "id" in row &&
      row.id === learning[1]
    )
      (pack.learning ??= {})[learning[1]] = { item: row };
    if (path === "content/glossary.json" && Array.isArray(row))
      pack.glossary = Object.fromEntries(
        row
          .filter((item) => item && typeof item.id === "string")
          .map((item) => [item.id, item]),
      );
  }
  await browserState(
    key,
    JSON.stringify({ version: next.version, pack, files }),
  );
  snapshot = next;
  usePublicContent.setState({ version: next.version, pack });
}
