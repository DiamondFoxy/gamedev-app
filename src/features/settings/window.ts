import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import { platform } from "../pro/platform";
export type Mode = "Windowed" | "Fullscreen" | "Borderless";
export const desktop = platform === "desktop";
export async function currentSize() {
  if (!desktop) return { width: window.innerWidth, height: window.innerHeight };
  const handle = getCurrentWindow();
  const [size, scale] = await Promise.all([
    handle.innerSize(),
    handle.scaleFactor(),
  ]);
  return {
    width: Math.round(size.width / scale),
    height: Math.round(size.height / scale),
  };
}
export async function applyWindow(mode: Mode, width: number, height: number) {
  if (!desktop) return;
  const handle = getCurrentWindow();
  if (mode === "Fullscreen") {
    await handle.setFullscreen(true);
    return;
  }
  if (
    width < 420 ||
    height < 420 ||
    width > 10000 ||
    height > 10000 ||
    !Number.isInteger(width) ||
    !Number.isInteger(height)
  )
    throw new Error("Use whole-pixel dimensions between 420 and 10,000.");
  await handle.setFullscreen(false);
  await handle.setDecorations(false);
  if (mode === "Borderless") {
    const { currentMonitor, PhysicalPosition, PhysicalSize } =
      await import("@tauri-apps/api/window");
    const monitor = await currentMonitor();
    if (monitor) {
      await handle.setPosition(
        new PhysicalPosition(monitor.position.x, monitor.position.y),
      );
      await handle.setSize(
        new PhysicalSize(monitor.size.width, monitor.size.height),
      );
      return;
    }
  }
  await handle.setSize(new LogicalSize(width, height));
}
