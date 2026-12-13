import type { Lesson } from "../learning/model";
const prefix = "offline-lesson:";
function key(id: string, lessonId: string) {
  return prefix + id + ":" + lessonId;
}
export function saveOffline(id: string, lesson: Lesson) {
  const entry = {
    expires: Date.now() + 24 * 60 * 60 * 1000,
    lesson: {
      ...lesson,
      video: "",
      steps: lesson.steps.map((s) => ({ ...s, image: "" })),
    },
  };
  localStorage.setItem(key(id, lesson.id), JSON.stringify(entry));
}
export function loadOffline(id: string, lessonId: string): Lesson | null {
  const storageKey = key(id, lessonId);
  try {
    const cached = localStorage.getItem(storageKey);
    if (!cached) return null;
    const parsed = JSON.parse(cached) as { expires: number; lesson: Lesson };
    if (parsed.expires > Date.now()) return parsed.lesson;
  } catch {
    /* A damaged browser cache is disposable. */
  }
  localStorage.removeItem(storageKey);
  return null;
}
export function clearOffline(id: string) {
  const start = prefix + id + ":";
  Object.keys(localStorage)
    .filter((k) => k.startsWith(start))
    .forEach((k) => localStorage.removeItem(k));
}
export function hasOffline(id: string) {
  return Object.keys(localStorage).some(
    (k) =>
      k.startsWith(prefix + id + ":") &&
      loadOffline(id, k.slice((prefix + id + ":").length))?.pro === true,
  );
}
