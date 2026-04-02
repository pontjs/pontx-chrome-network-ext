import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "path";
import { copyFileSync, mkdirSync, existsSync } from "fs";

export default defineConfig({
  base: "",
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "copy-manifest",
      closeBundle() {
        const distDir = resolve(__dirname, "dist");
        if (!existsSync(distDir)) mkdirSync(distDir, { recursive: true });
        copyFileSync(
          resolve(__dirname, "manifest.json"),
          resolve(distDir, "manifest.json")
        );
        // Copy icons
        const iconsDir = resolve(distDir, "public/icons");
        if (!existsSync(iconsDir)) mkdirSync(iconsDir, { recursive: true });
        const srcIcons = resolve(__dirname, "public/icons");
        if (existsSync(srcIcons)) {
          for (const file of ["icon16.png", "icon48.png", "icon128.png"]) {
            const src = resolve(srcIcons, file);
            if (existsSync(src)) {
              copyFileSync(src, resolve(iconsDir, file));
            }
          }
        }
      },
    },
  ],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        devtools: resolve(__dirname, "src/devtools/index.html"),
        panel: resolve(__dirname, "src/panel/index.html"),
        "service-worker": resolve(
          __dirname,
          "src/background/service-worker.ts"
        ),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === "service-worker") {
            return "src/background/service-worker.js";
          }
          return "assets/[name]-[hash].js";
        },
      },
    },
  },
});
