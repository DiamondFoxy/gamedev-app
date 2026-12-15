type Closable = { close(): Promise<void> };

/**
 * Holds the update handle the panel shows. A newer check replaces it and
 * closes the old one only after the replacement exists, so Install never
 * uses a closed handle. While an install runs, the handle stays fixed.
 */
export function updateHandleSlot<T extends Closable>(
  onChange: (value: T | null) => void,
) {
  let current: T | null = null;
  let locked = false;
  const close = (value: T | null) => {
    if (value) void value.close().catch(() => undefined);
  };
  return {
    get current() {
      return current;
    },
    offer(next: T | null) {
      if (next === current) return;
      if (locked) return close(next);
      const previous = current;
      current = next;
      onChange(next);
      close(previous);
    },
    lock() {
      locked = true;
    },
    unlock() {
      locked = false;
    },
    dispose() {
      const previous = current;
      current = null;
      close(previous);
    },
  };
}
