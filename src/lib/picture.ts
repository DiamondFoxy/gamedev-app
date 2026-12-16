/**
 * The public content feed points at web copies of the pictures and videos
 * the app ships with (so older versions can still show them). When the app
 * has the same file built in, use that: it works offline and loads at once.
 */
export const FEED_MEDIA =
  "https://raw.githubusercontent.com/DiamondFoxy/gamedev-content/main/public/learning/";

export function localPicture(src: string | undefined) {
  if (!src || !src.startsWith(FEED_MEDIA)) return src;
  return "/learning/" + src.slice(FEED_MEDIA.length);
}

/** onError handler: fall back to the web copy if the built-in file is missing. */
export function fallbackToWeb(original: string | undefined) {
  return (event: { currentTarget: HTMLImageElement | HTMLVideoElement }) => {
    const element = event.currentTarget;
    if (original && original.startsWith(FEED_MEDIA) && element.src !== original)
      element.src = original;
  };
}
