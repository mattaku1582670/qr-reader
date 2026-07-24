import { PNG } from "pngjs";
import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { decodeQrPixels } from "../src/qrDecoder";

async function createQr(text: string): Promise<PNG> {
  const buffer = await QRCode.toBuffer(text, {
    errorCorrectionLevel: "M",
    margin: 4,
    scale: 6,
    type: "png",
  });
  return PNG.sync.read(buffer);
}

function compositeHorizontally(images: PNG[]): PNG {
  const gap = 48;
  const width = images.reduce((sum, image) => sum + image.width, 0) + gap * (images.length - 1);
  const height = Math.max(...images.map((image) => image.height));
  const output = new PNG({ width, height, colorType: 6 });
  output.data.fill(255);

  let xOffset = 0;
  for (const image of images) {
    PNG.bitblt(image, output, 0, 0, image.width, image.height, xOffset, 0);
    xOffset += image.width + gap;
  }
  return output;
}

function compositeGrid(images: PNG[], columns: number): PNG {
  const gap = 48;
  const cellWidth = Math.max(...images.map((image) => image.width));
  const cellHeight = Math.max(...images.map((image) => image.height));
  const rows = Math.ceil(images.length / columns);
  const output = new PNG({
    width: columns * cellWidth + (columns - 1) * gap,
    height: rows * cellHeight + (rows - 1) * gap,
    colorType: 6,
  });
  output.data.fill(255);

  images.forEach((image, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    PNG.bitblt(
      image,
      output,
      0,
      0,
      image.width,
      image.height,
      column * (cellWidth + gap),
      row * (cellHeight + gap),
    );
  });
  return output;
}

describe("decodeQrPixels", () => {
  it("単一のQRコードを読み取る", async () => {
    const image = await createQr("https://example.com/single");
    const values = decodeQrPixels(
      new Uint8ClampedArray(image.data),
      image.width,
      image.height,
    );
    expect(values).toContain("https://example.com/single");
  });

  it("1枚から複数のQRコードを読み取る", async () => {
    const image = compositeHorizontally([
      await createQr("first-result"),
      await createQr("second-result"),
    ]);
    const values = decodeQrPixels(
      new Uint8ClampedArray(image.data),
      image.width,
      image.height,
    );
    expect(new Set(values)).toEqual(new Set(["first-result", "second-result"]));
  });

  it("格子状に配置されたQRコードをすべて読み取る", async () => {
    const expected = ["grid-a", "grid-b", "grid-c", "grid-d"];
    const image = compositeGrid(
      await Promise.all(expected.map((value) => createQr(value))),
      2,
    );
    const values = decodeQrPixels(
      new Uint8ClampedArray(image.data),
      image.width,
      image.height,
    );
    expect(new Set(values)).toEqual(new Set(expected));
  });

  it("読み取ったUnicode文字列を改変しない", async () => {
    const expected = `結果-${String.fromCodePoint(0x1f642)}`;
    const image = await createQr(expected);
    const values = decodeQrPixels(
      new Uint8ClampedArray(image.data),
      image.width,
      image.height,
    );
    expect(values).toContain(expected);
  });
});
