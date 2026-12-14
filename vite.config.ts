import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig(({ mode }) => ({
  base: mode === "standalone" ? "./" : process.env.MVP_BASE_PATH || "/",
  build:
    mode === "standalone"
      ? {
          assetsInlineLimit: Number.MAX_SAFE_INTEGER,
          cssCodeSplit: false,
          modulePreload: false,
          rollupOptions: { output: { inlineDynamicImports: true } },
        }
      : undefined,
  define: {
    "import.meta.env.VITE_RELAY_URL": JSON.stringify(
      mode === "standalone"
        ? ""
        : loadEnv(mode, process.cwd(), "VITE_RELAY_URL").VITE_RELAY_URL ||
            loadEnv(mode, process.cwd(), "RELAY_URL").RELAY_URL ||
            "",
    ),
    "import.meta.env.VITE_PRO_MONTHLY_PRICE": JSON.stringify(
      loadEnv(mode, process.cwd(), "PRO_MONTHLY_PRICE").PRO_MONTHLY_PRICE ?? "",
    ),
  },
  plugins: [
    ...(mode === "standalone"
      ? [
          {
            name: "standalone-editors",
            enforce: "pre" as const,
            transform(source: string, id: string) {
              if (id.endsWith("/features/lab/editor.tsx"))
                return source.replaceAll("?worker", "?worker&inline");
              if (!id.endsWith("/features/lab/screen.tsx")) return;
              const phaser = readFileSync(
                "node_modules/phaser/dist/phaser.min.js",
                "utf8",
              )
                .replaceAll("\r\n", "\n")
                .replace(/<\/script/gi, "<\\/script");
              const runner = readFileSync("public/lab-runner.js", "utf8")
                .replaceAll("\r\n", "\n")
                .replace(/<\/script/gi, "<\\/script");
              const approved = [phaser, runner]
                .map(
                  (script) =>
                    "'sha256-" +
                    createHash("sha256").update(script).digest("base64") +
                    "'",
                )
                .join(" ");
              const document = readFileSync("public/lab-runner.html", "utf8")
                .replace(
                  "script-src 'self' blob:",
                  "script-src " + approved + " blob:",
                )
                .replace('<script defer src="./lab-phaser.js"></script>', "")
                .replace('<script defer src="./lab-runner.js"></script>', "")
                .replace(
                  "</body>",
                  () =>
                    "<script>" +
                    phaser +
                    "</script><script>" +
                    runner +
                    "</script></body>",
                );
              const src =
                "data:text/html;base64," +
                Buffer.from(document).toString("base64");
              return source.replace(
                'import.meta.env.BASE_URL + "lab-runner.html"',
                JSON.stringify(src),
              );
            },
          },
        ]
      : []),
    {
      name: "phaser-playground-runtime",
      configureServer(server) {
        server.middlewares.use("/lab-phaser.js", (_req, res) => {
          res.setHeader("Content-Type", "application/javascript");
          res.end(
            readFileSync(
              new URL(
                "./node_modules/phaser/dist/phaser.min.js",
                import.meta.url,
              ),
            ),
          );
        });
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "lab-phaser.js",
          source: readFileSync(
            new URL(
              "./node_modules/phaser/dist/phaser.min.js",
              import.meta.url,
            ),
          ),
        });
      },
    },
    react(),
    tailwind(),
    VitePWA({
      disable: mode === "standalone",
      registerType: "autoUpdate",
      injectRegister: null,
      manifest: {
        name: "Game Dev Learning",
        short_name: "Game Dev Learning",
        theme_color: "#181825",
        background_color: "#1e1e2e",
        display: "standalone",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,woff2,webmanifest}"],
        maximumFileSizeToCacheInBytes: 9000000,
      },
    }),
  ],
  server: { port: 1420, strictPort: true },
}));
