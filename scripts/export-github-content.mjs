import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const output = resolve(process.argv[2] ?? "github-content-export");
const source = async (path) => JSON.parse(await readFile(path, "utf8"));
const { paths, lessons, glossary } = await source(
  "src/features/learning/device-data.json",
);
const exercises = await source("src/features/lab/device-exercises.json");
const guide = await source("src/features/help/guide.strings.json");
const files = new Map([
  ["content/ui/strings.json", { guide }],
  ["content/glossary.json", glossary],
  [
    "content/settings.json",
    { pricing: { currency: "BHD", symbol: "BD", monthly: 7.5, yearly: 55.8 } },
  ],
]);
for (const [folder, rows] of [
  ["paths", paths],
  ["lessons", lessons],
  ["codelab", exercises],
]) {
  for (const row of rows) {
    if (!/^[a-z\d-]+$/i.test(row.id)) throw Error("Invalid content ID");
    files.set("content/" + folder + "/" + row.id + ".json", row);
  }
}
// ①–④ structured Tutorials, Chapters and Glossary terms (content/learning/<kind>/<id>.json).
const learning = "content/learning";
for (const kind of await readdir(learning)) {
  if (kind.endsWith(".json")) continue;
  for (const name of await readdir(join(learning, kind))) {
    const row = await source(join(learning, kind, name));
    if (!/^[a-z\d-]+$/i.test(row.id) || name !== row.id + ".json")
      throw Error("Invalid learning content ID: " + name);
    files.set(learning + "/" + kind + "/" + name, row);
  }
}
files.set(learning + "/index.json", await source(join(learning, "index.json")));
const hashes = {};
for (const [path, value] of files) {
  const file = join(output, path);
  const bytes = JSON.stringify(value, null, 2) + "\n";
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, bytes);
  hashes[path] = createHash("sha256").update(bytes).digest("hex");
}
await writeFile(
  join(output, "content/manifest.json"),
  JSON.stringify({ version: 8, sha256: hashes }, null, 2) + "\n",
);
console.log("Exported " + files.size + " public content files to " + output);
