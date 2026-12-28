import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4174/free-games/";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "pages.smoke.ts",
  timeout: 90_000,
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: {
    cwd: "./apps/frontend",
    command:
      "node_modules/.bin/vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4174 --strictPort",
    url: baseURL,
  },
});
