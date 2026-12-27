import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 2,
  timeout: 30_000,

  expect: {
    timeout: 10_000,
  },

  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    baseURL: process.env.FRONTEND_URL ?? "http://frontend:5173",
    headless: true,
    ...devices["Desktop Chrome"],
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },

  projects: [
    {
      name: "chromium",
      testIgnore: /rpg-.*\.spec\.ts/,
    },
    {
      name: "gameplay",
      testMatch: "**/rpg-gameplay.spec.ts",
    },
    {
      name: "visual",
      testMatch: "**/rpg-visual.spec.ts",
      workers: 1,
      timeout: 90000,
    },
  ],
});
