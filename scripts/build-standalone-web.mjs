import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const output = resolve("release", version, "web-standalone");
const compiled = spawnSync(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "build",
    "--mode",
    "standalone",
    "--configLoader",
    "native",
    "--outDir",
    output,
  ],
  { stdio: "inherit" },
);
if (compiled.status !== 0) process.exit(compiled.status ?? 1);
const index = join(output, "index.html");
let html = readFileSync(index, "utf8");
const svgFiles = [
  "gdl-logo.svg",
  "gdl-avatar.svg",
  "gdl-hero.svg",
  "sprite.svg",
  "collider.svg",
];
html = html.replace(
  /<script\b[^>]*src="([^"]+)"[^>]*><\/script>/,
  (_tag, path) => {
    let source = readFileSync(join(output, path), "utf8");
    for (const filename of svgFiles) {
      const inline =
        "data:image/svg+xml;base64," +
        readFileSync(join("public", filename)).toString("base64");
      const names = [JSON.stringify(filename), JSON.stringify("./" + filename)];
      for (const name of names)
        source = source.replaceAll(name, JSON.stringify(inline));
      source = source.replace(
        new RegExp('"(?:\\./)?"\\s*\\+\\s*' + JSON.stringify(inline), "g"),
        JSON.stringify(inline),
      );
      // Some Vite expressions retain the base path in a variable.
      source = source.replaceAll('+"' + inline + '"', '&&"' + inline + '"');
    }
    return (
      '<script type="module">' +
      source.replace(/<\/script/gi, "<\\/script") +
      "</script>"
    );
  },
);
html = html.replace(
  /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
  (_tag, path) =>
    "<style>" +
    readFileSync(join(output, path), "utf8").replace(
      /<\/style/gi,
      "<\\/style",
    ) +
    "</style>",
);
html = html.replace(
  /<link[^>]*rel="(?:icon|manifest|modulepreload)"[^>]*>/g,
  "",
);
if (/<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(html))
  throw Error(
    "Standalone build still refers to a separate script or stylesheet.",
  );
writeFileSync(index, html);
console.log(index);
