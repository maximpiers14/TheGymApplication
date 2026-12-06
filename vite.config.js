import { createHash } from "node:crypto";
import { copyFileSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// BASE_PATH: the folder the web version lives in. "/" for Netlify and the Android app;
// for GitHub Pages: "/TheGymApplication/" (see package.json "build:github").
const base = process.env.BASE_PATH || "/";

export default defineConfig({
  base,
  plugins: [react(), offlineFiles()],
});

/**
 * After building: tells the offline helper (dist/sw.js) which files make up the app,
 * and copies index.html to 404.html (GitHub Pages shows that for /exercises/3 etc.).
 */
function offlineFiles() {
  return {
    name: "offline-files",
    apply: "build",
    closeBundle() {
      const dist = "dist";
      const skip = new Set(["sw.js", "_redirects", "404.html"]);
      const files = [];
      const walk = (dir) => {
        for (const name of readdirSync(dir)) {
          const path = join(dir, name);
          if (statSync(path).isDirectory()) walk(path);
          else files.push(relative(dist, path).replaceAll("\\", "/"));
        }
      };
      walk(dist);
      const list = files.filter((f) => !skip.has(f)).sort();
      const hash = createHash("sha256");
      for (const f of list) hash.update(f).update(readFileSync(join(dist, f)));
      const version = hash.digest("hex").slice(0, 12);

      const sw = readFileSync(join(dist, "sw.js"), "utf8")
        .replace("const FILES = [];", `const FILES = ${JSON.stringify(list)};`)
        .replace('const VERSION = "dev";', `const VERSION = "${version}";`);
      writeFileSync(join(dist, "sw.js"), sw);
      copyFileSync(join(dist, "index.html"), join(dist, "404.html"));
    },
  };
}
