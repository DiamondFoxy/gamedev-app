import { readFileSync } from "node:fs";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig(({ mode }) => ({
  base: process.env.MVP_BASE_PATH || "/",
  define: {
    "import.meta.env.VITE_PRO_MONTHLY_PRICE": JSON.stringify(
      loadEnv(mode, process.cwd(), "PRO_MONTHLY_PRICE").PRO_MONTHLY_PRICE ?? "",
    ),
  },
  plugins: [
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
