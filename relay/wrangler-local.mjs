import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";

const require = createRequire(import.meta.url);
// Stage outside the OneDrive checkout to avoid the bundler traversing inaccessible directories.
const folder = await mkdtemp(join(tmpdir(), "gamedev-worker-"));
const source = await readFile("relay/worker.mjs", "utf8");
await writeFile(
  join(folder, "worker.mjs"),
  source.replace('from "hash-wasm"', 'from "./hash-wasm.mjs"'),
);
const library = await readFile(
  join(dirname(require.resolve("hash-wasm")), "index.esm.js"),
  "utf8",
);
const imports = [];
for (const name of ["argon2", "blake2b"]) {
  const literal = new RegExp(
    'var name(\\$[a-z]+) = "' +
      name +
      '";\\s+var data\\1 = "([A-Za-z0-9+/=]+)";',
  ).exec(library);
  if (!literal) throw Error("Unsupported hash-wasm layout for " + name);
  await writeFile(
    join(folder, name + ".wasm"),
    Buffer.from(literal[2], "base64"),
  );
  imports.push("import " + name + 'Module from "./' + name + '.wasm";');
}
// Workers load compiled WASM modules as imports and prohibit dynamic compilation.
const marker = "const promise = WebAssembly.compile(asm.buffer);";
if (!library.includes(marker))
  throw Error("Unsupported hash-wasm WebAssembly loader.");
await writeFile(
  join(folder, "hash-wasm.mjs"),
  imports.join("\n") +
    "\n" +
    library
      .replace("const asm = decodeBase64(binary.data);", "")
      .replace(
        marker,
        "const promise = Promise.resolve(({ argon2: argon2Module, blake2b: blake2bModule })[binary.name]);",
      ),
);

await writeFile(
  join(folder, "wrangler.toml"),
  (await readFile("relay/wrangler.toml", "utf8")).trim() +
    '\nfind_additional_modules = true\n[[rules]]\ntype = "ESModule"\nglobs = ["**/*.mjs"]\nfallthrough = true\n[[rules]]\ntype = "CompiledWasm"\nglobs = ["**/*.wasm"]\nfallthrough = true\n',
);
const child = spawn(
  process.execPath,
  [
    resolve("node_modules", "wrangler", "bin", "wrangler.js"),
    "dev",
    "--no-bundle",
    "--local",
    "--ip",
    "127.0.0.1",
    "--var",
    "RELAY_MODE:mock",
    ...process.argv.slice(2),
  ],
  { cwd: folder, stdio: "inherit" },
);
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
