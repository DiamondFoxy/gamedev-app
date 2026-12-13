import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results-reference",
  testMatch: "**/reference-screens.spec.ts",
  snapshotPathTemplate: "{testDir}/../design/reference/{arg}{ext}",
  updateSnapshots: "none",
  use: { baseURL: "http://127.0.0.1:1421", browserName: "chromium" },
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --port 1421 --strictPort",
    url: "http://127.0.0.1:1421",
    reuseExistingServer: false,
  },
});
