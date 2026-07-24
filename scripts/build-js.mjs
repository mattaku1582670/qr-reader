import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const entryPoint = fileURLToPath(new URL("../src/main.tsx", import.meta.url));
const outputFile = fileURLToPath(new URL("../dist/app.js", import.meta.url));

await build({
  absWorkingDir: projectRoot,
  bundle: true,
  entryPoints: [entryPoint],
  format: "iife",
  minify: true,
  outfile: outputFile,
  platform: "browser",
  target: ["chrome120", "edge120"],
});
