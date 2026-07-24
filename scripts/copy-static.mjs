import { copyFile, mkdir } from "node:fs/promises";

const projectRoot = new URL("../", import.meta.url);
const outputDirectory = new URL("../dist/", import.meta.url);

await mkdir(outputDirectory, { recursive: true });
await copyFile(new URL("index.html", projectRoot), new URL("index.html", outputDirectory));
await copyFile(new URL("favicon.svg", projectRoot), new URL("favicon.svg", outputDirectory));
