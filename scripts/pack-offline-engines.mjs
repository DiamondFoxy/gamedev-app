import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { zipSync } from "fflate";

const output = new URL("../public/engine/", import.meta.url);
mkdirSync(output, { recursive: true });
function files(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const local = join(dir, entry.name);
    const path = prefix + entry.name;
    if (entry.isDirectory()) return files(local, path + "/");
    return entry.isFile() ? [[path, readFileSync(local)]] : [];
  });
}
for (const engine of ["unity", "unreal", "godot"]) {
  for (const kind of ["starter", "helper"]) {
    const name = engine + "-" + kind;
    writeFileSync(
      new URL(name + ".zip", output),
      zipSync(Object.fromEntries(files(join("engine-assets", name))), {
        level: 6,
      }),
    );
  }
}
