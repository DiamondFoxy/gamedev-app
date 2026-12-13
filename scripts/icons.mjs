import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

function chunk(type, data) {
  const bytes = Buffer.concat([Buffer.from(type), data]);
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  const result = Buffer.alloc(12 + data.length);
  result.writeUInt32BE(data.length);
  bytes.copy(result, 4);
  result.writeUInt32BE((crc ^ 0xffffffff) >>> 0, result.length - 4);
  return result;
}
function icon(size) {
  const pixels = Buffer.alloc(size * (size * 4 + 1));
  for (let row = 0; row < size; row++)
    for (let column = 0; column < size; column++) {
      const x = column / size;
      const y = row / size;
      const white =
        (x > 0.24 && x < 0.42 && y > 0.48 && y < 0.53) ||
        (x > 0.305 && x < 0.355 && y > 0.415 && y < 0.595) ||
        Math.hypot(x - 0.64, y - 0.47) < 0.033 ||
        Math.hypot(x - 0.72, y - 0.54) < 0.033;
      const gamepad = x > 0.16 && x < 0.84 && y > 0.335 && y < 0.665;
      const index = row * (size * 4 + 1) + column * 4 + 1;
      pixels.set(
        white
          ? [255, 255, 255, 255]
          : gamepad
            ? [108, 92, 231, 255]
            : [24, 24, 37, 255],
        index,
      );
    }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
mkdirSync("public", { recursive: true });
mkdirSync("src-tauri/icons", { recursive: true });
for (const size of [192, 512])
  writeFileSync("public/icon-" + size + ".png", icon(size));
writeFileSync("src-tauri/icons/source.png", icon(512));
