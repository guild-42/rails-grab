import fs from "node:fs";
import { defineConfig } from "tsup";

const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8")) as {
  version: string;
};

const banner = `/**
 * rails-grab v${packageJson.version}
 * https://github.com/sangyeolyi/rails-grab
 * MIT License
 */`;

export default defineConfig([
  // ESM + CJS library build
  {
    entry: ["./src/index.ts"],
    format: ["cjs", "esm"],
    dts: true,
    clean: true,
    splitting: false,
    sourcemap: false,
    target: "esnext",
    platform: "browser",
    treeshake: true,
    banner: { js: banner },
    external: ["react-grab"],
  },
  // IIFE global build (for <script> tag loading)
  {
    entry: ["./src/index.ts"],
    format: ["iife"],
    globalName: "RailsGrab",
    outExtension: () => ({ js: ".global.js" }),
    dts: false,
    clean: false,
    minify: true,
    splitting: false,
    sourcemap: false,
    target: "esnext",
    platform: "browser",
    treeshake: true,
    noExternal: [/.*/],
    banner: { js: banner },
  },
]);
