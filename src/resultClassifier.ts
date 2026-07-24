import type { ResultKind, ScanResult } from "./types";

const IMAGE_EXTENSIONS = /\.(?:avif|bmp|gif|jpe?g|png|svg|webp)$/i;

export function classifyResult(value: string): ResultKind {
  const trimmed = value.trim();

  if (/^data:image\/[a-z0-9.+-]+(?:;[a-z0-9=.+-]+)*(?:;base64)?,/i.test(trimmed)) {
    return "image";
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "text";
    }
    return IMAGE_EXTENSIONS.test(url.pathname) ? "image" : "url";
  } catch {
    return "text";
  }
}

export function createScanResults(values: readonly string[]): ScanResult[] {
  const uniqueValues = [...new Set(values)];
  return uniqueValues.map((text, index) => ({
    id: `${Date.now()}-${index}-${crypto.randomUUID()}`,
    text,
    kind: classifyResult(text),
  }));
}

export function isSafeWebUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
