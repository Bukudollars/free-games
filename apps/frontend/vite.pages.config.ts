import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  mode: "pages",
  root: "pages",
  base: "/free-games/",
  publicDir: "../public",
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "hex-notices",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "notices.txt",
          source: [
            "@babylonjs/core/NOTICE.md",
            "@fontsource-variable/geist/LICENSE",
            "tailwindcss/LICENSE",
            "tw-animate-css/LICENSE",
            "shadcn/LICENSE.md",
          ]
            .map(
              (path) =>
                path +
                "\n\n" +
                readFileSync(new URL(`./node_modules/${path}`, import.meta.url), "utf8"),
            )
            .join("\n\n"),
        });
      },
    },
  ],
  build: {
    outDir: "../dist-pages",
    emptyOutDir: true,
    license: { fileName: "third-party-licenses.md" },
  },
});
