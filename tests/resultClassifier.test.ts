import { describe, expect, it, vi } from "vitest";
import { classifyResult, createScanResults, isSafeWebUrl } from "../src/resultClassifier";

describe("classifyResult", () => {
  it.each([
    ["https://example.com/path", "url"],
    ["http://example.com/a?b=1", "url"],
    ["https://example.com/photo.PNG?size=large", "image"],
    ["data:image/png;base64,AAAA", "image"],
    ["通常のテキスト", "text"],
    ["javascript:alert(1)", "text"],
    ["file:///C:/image.png", "text"],
    ["not a url", "text"],
  ])("%s を %s に分類する", (value, expected) => {
    expect(classifyResult(value)).toBe(expected);
  });
});

describe("createScanResults", () => {
  it("同一入力内の重複結果を統合する", () => {
    vi.stubGlobal("crypto", { randomUUID: vi.fn(() => "test-id") });
    const results = createScanResults(["a", "b", "a"]);
    expect(results.map((result) => result.text)).toEqual(["a", "b"]);
    vi.unstubAllGlobals();
  });
});

describe("isSafeWebUrl", () => {
  it("HTTPとHTTPSだけを許可する", () => {
    expect(isSafeWebUrl("https://example.com")).toBe(true);
    expect(isSafeWebUrl("mailto:test@example.com")).toBe(false);
    expect(isSafeWebUrl("javascript:alert(1)")).toBe(false);
  });
});
