/**
 * The public content feed points at web copies of the pictures and videos
 * the app ships with (so older versions can still show them). When the app
 * has the same file built in, use that: it works offline and loads at once.
 */
export const FEED_MEDIA =
  "https://raw.githubusercontent.com/DiamondFoxy/gamedev-content/main/public/learning/";

export function localPicture(src: string | undefined) {
  if (!src) return src;
  const path = src.startsWith(FEED_MEDIA)
    ? "/learning/" + src.slice(FEED_MEDIA.length)
    : src;
  // Built-in pictures live under the app's base path: "/" in the installed
  // app, "/gamedev-content/" on the public GitHub Pages site.
  return path.startsWith("/learning/") ? withBase(path) : path;
}

export function withBase(path: string) {
  const base = import.meta.env?.BASE_URL ?? "/";
  return base.replace(/\/$/, "") + path;
}

/** onError handler: fall back to the web copy if the built-in file is missing. */
export function fallbackToWeb(original: string | undefined) {
  return (event: { currentTarget: HTMLImageElement | HTMLVideoElement }) => {
    const element = event.currentTarget;
    if (original && original.startsWith(FEED_MEDIA) && element.src !== original)
      element.src = original;
  };
}
