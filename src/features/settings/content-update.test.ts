import { expect, test, vi } from "vitest";
import { stageContentUpdate, type ContentSnapshot } from "./content-update";

const root = new URL("https://fixture.example/");
const path = "content/settings.json";
const hash = "44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a";
const initial: ContentSnapshot = { version: 0, files: new Map() };

function fakeServer(payload: string) {
  return vi.fn<typeof fetch>(async (url) =>
    String(url).endsWith("/manifest.json")
      ? Response.json({ version: 1, sha256: { [path]: hash } })
      : new Response(payload),
  );
}

test("stages verified files and skips existing versions", async () => {
  const server = fakeServer("{}");
  const snapshot = await stageContentUpdate(root, initial, server);
  expect(snapshot.files.get(path)?.hash).toBe(hash);
  expect(await stageContentUpdate(root, snapshot, server)).toBe(snapshot);
  expect(server).toHaveBeenCalledTimes(3);
});

test("rejects modified bytes without mutating the current snapshot", async () => {
  await expect(
    stageContentUpdate(root, initial, fakeServer("[]")),
  ).rejects.toThrow("Checksum mismatch");
  expect(initial.files.size).toBe(0);
});
