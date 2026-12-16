import { create } from "zustand";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { usePublicContent } from "../settings/public-content";

export type Pack = Record<string, Record<string, unknown>>;
export type ContentVersion = { content: Pack; revision: number };
export type DraftVersion = ContentVersion & {
  draft: boolean;
  history: { id: number; at: number }[];
};
export function contentAction<T>(action: string, value?: unknown) {
  return invoke<T>("local_content", { action, value }).catch(
    (error: unknown) => {
      throw new Error(
        typeof error === "string" ? error : "Could not update local content.",
      );
    },
  );
}
export const useLocalPreview = create<{ content?: Pack }>(() => ({}));
export function useContent(publishedOnly = false) {
  const preview = useLocalPreview((state) => state.content);
  const remote = usePublicContent((state) => state.pack);
  const result = useQuery({
    queryKey: ["local-content"],
    networkMode: "always",
    queryFn: () =>
      isTauri()
        ? contentAction<ContentVersion>("read")
        : Promise.resolve({ content: {} as Pack, revision: 0 }),
    staleTime: Infinity,
    retry: false,
  });
  const local = preview && !publishedOnly ? preview : result.data?.content;
  const merged = useMemo(() => {
    if (!remote) return local;
    const contents = { ...remote, ...local };
    for (const scope of Object.keys(remote))
      contents[scope] = { ...remote[scope], ...local?.[scope] };
    return contents;
  }, [local, remote]);
  return merged
    ? {
        ...result,
        data: { content: merged, revision: result.data?.revision ?? 0 },
      }
    : result;
}
/** Empty picture fields in a patch (an older feed or edit) must not hide a
 * built-in picture, so they are dropped before merging. */
const pictureKeys = new Set(["cover", "image", "video", "thumbnail"]);
function withoutBlankPictures(patch: object) {
  return Object.fromEntries(
    Object.entries(patch).filter(
      ([key, value]) => !(pictureKeys.has(key) && value === ""),
    ),
  );
}
export function mergeRows<T extends { id: string }>(
  rows: T[],
  patches?: Record<string, unknown>,
): T[] {
  const overrides = patches ?? {};
  const result = new Map(rows.map((row) => [row.id, row]));
  for (const [id, patch] of Object.entries(overrides)) {
    if (!patch || typeof patch !== "object") continue;
    if ((patch as { _remove?: boolean })._remove) result.delete(id);
    else
      result.set(id, {
        ...result.get(id),
        ...withoutBlankPictures(patch),
        id,
      } as T);
  }
  return [...result.values()];
}
export function downloadFile(
  body: string,
  name: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export async function resizePhoto(file: File, size: string) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 12_000_000
  )
    throw Error("Choose a PNG, JPEG, or WebP smaller than 12 MB.");
  const image = await createImageBitmap(file);
  try {
    const [width, height] = size.split("×").map(Number);
    const scale = Math.min(
      (width || 1200) / image.width,
      (height || 600) / image.height,
      1,
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("The image could not be resized.");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.85);
  } finally {
    image.close();
  }
}

export async function saveExport(
  kind: "backup" | "content" | "theme",
  body: string,
) {
  if (isTauri()) {
    try {
      return await invoke<boolean>("save_local_export", { kind, body });
    } catch (error) {
      throw new Error(
        typeof error === "string" ? error : "Could not save the file.",
      );
    }
  }
  const names = {
    backup: "game-learning.gdqbackup",
    content: "game-learning-content.json",
    theme: "game-learning-theme.json",
  };
  downloadFile(
    body,
    names[kind],
    kind === "backup" ? "application/octet-stream" : "application/json",
  );
  return true;
}
