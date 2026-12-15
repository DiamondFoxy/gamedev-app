import { describe, expect, it, vi } from "vitest";
import { updateHandleSlot } from "./update-handle";

const handle = (name: string) => ({
  name,
  close: vi.fn(() => Promise.resolve()),
});

describe("updateHandleSlot", () => {
  it("keeps the shown handle open until a newer check replaces it", () => {
    const shown: (string | null)[] = [];
    const slot = updateHandleSlot<ReturnType<typeof handle>>((value) =>
      shown.push(value?.name ?? null),
    );
    const first = handle("first");
    const second = handle("second");
    slot.offer(first);
    expect(first.close).not.toHaveBeenCalled();
    slot.offer(second);
    expect(shown).toEqual(["first", "second"]);
    expect(first.close).toHaveBeenCalledOnce();
    expect(second.close).not.toHaveBeenCalled();
    expect(slot.current).toBe(second);
  });

  it("closes newer handles instead of swapping during an install", () => {
    const slot = updateHandleSlot<ReturnType<typeof handle>>(() => undefined);
    const installing = handle("installing");
    const late = handle("late");
    slot.offer(installing);
    slot.lock();
    slot.offer(late);
    expect(slot.current).toBe(installing);
    expect(installing.close).not.toHaveBeenCalled();
    expect(late.close).toHaveBeenCalledOnce();
    slot.unlock();
    slot.dispose();
    expect(installing.close).toHaveBeenCalledOnce();
    expect(slot.current).toBeNull();
  });

  it("ignores the same handle offered twice", () => {
    const onChange = vi.fn();
    const slot = updateHandleSlot<ReturnType<typeof handle>>(onChange);
    const only = handle("only");
    slot.offer(only);
    slot.offer(only);
    expect(onChange).toHaveBeenCalledOnce();
    expect(only.close).not.toHaveBeenCalled();
  });
});
