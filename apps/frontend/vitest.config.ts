import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const simulation = "tests/hex-!(animation|camera|hotbar|test-mode|weapon-models).test.ts";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "simulation", environment: "node", include: [simulation] } },
      {
        extends: true,
        test: {
          name: "frontend",
          environment: "jsdom",
          setupFiles: ["./tests/setup.ts"],
          include: ["tests/**/*.test.{ts,tsx}"],
          exclude: [simulation],
        },
      },
    ],
    clearMocks: true,
    restoreMocks: true,
  },
});
