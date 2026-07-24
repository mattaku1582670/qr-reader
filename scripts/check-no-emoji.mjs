import { readFile, readdir } from "node:fs/promises";
import { extname, join } from "node:path";

const roots = ["src", "README.md", "index.html"];
const allowedExtensions = new Set([".ts", ".tsx", ".css", ".md", ".html"]);
const emojiPattern = /\p{Extended_Pictographic}/u;
const failures = [];

async function inspect(path) {
  const entries = await readdir(path, { withFileTypes: true }).catch(() => null);
  if (entries) {
    for (const entry of entries) {
      await inspect(join(path, entry.name));
    }
    return;
  }

  if (!allowedExtensions.has(extname(path))) return;
  const content = await readFile(path, "utf8");
  if (emojiPattern.test(content)) failures.push(path);
}

for (const root of roots) await inspect(root);

if (failures.length > 0) {
  throw new Error(`絵文字が見つかりました: ${failures.join(", ")}`);
}

console.log("アプリ管理下の文言に絵文字はありません。");
