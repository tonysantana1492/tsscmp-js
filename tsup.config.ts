import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/node.ts"],
  format: ["cjs", "esm"],
  platform: "neutral",
  external: ["node:crypto"],
  target: "es2022",
  splitting: false,
  dts: true,
  clean: true,
});
