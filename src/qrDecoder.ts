import {
  BarcodeFormat,
  BinaryBitmap,
  ChecksumException,
  DecodeHintType,
  FormatException,
  HybridBinarizer,
  LuminanceSource,
  NotFoundException,
  QRCodeReader,
  RGBLuminanceSource,
  Result,
} from "@zxing/library";

const hints = new Map<DecodeHintType, unknown>([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]],
  [DecodeHintType.TRY_HARDER, true],
  [DecodeHintType.CHARACTER_SET, "UTF-8"],
]);

export function decodeQrPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): string[] {
  const luminances = toLuminances(data, width, height);
  const source = new RGBLuminanceSource(luminances, width, height);
  const values: string[] = [];

  for (const region of createScanRegions(width, height)) {
    const cropped = source.crop(region.left, region.top, region.width, region.height);
    const result = decodeSource(cropped) ?? decodeSource(cropped.invert());
    if (result && !values.includes(result.getText())) {
      values.push(result.getText());
    }
  }

  return values;
}

export function decodeQrImageData(imageData: ImageData): string[] {
  return decodeQrPixels(imageData.data, imageData.width, imageData.height);
}

function decodeSource(source: LuminanceSource): Result | null {
  const bitmap = new BinaryBitmap(new HybridBinarizer(source));
  try {
    const singleReader = new QRCodeReader();
    return singleReader.decode(bitmap, hints);
  } catch (error) {
    if (
      error instanceof NotFoundException ||
      error instanceof ChecksumException ||
      error instanceof FormatException
    ) {
      return null;
    }
    throw error;
  }
}

function toLuminances(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const pixelCount = width * height;
  if (data.length === pixelCount) return new Uint8ClampedArray(data);
  if (data.length !== pixelCount * 4) {
    throw new Error("画像の画素データ形式が正しくありません。");
  }

  const luminances = new Uint8ClampedArray(pixelCount);
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const sourceOffset = pixel * 4;
    luminances[pixel] = Math.round(
      data[sourceOffset] * 0.299 +
      data[sourceOffset + 1] * 0.587 +
      data[sourceOffset + 2] * 0.114,
    );
  }
  return luminances;
}

interface ScanRegion {
  left: number;
  top: number;
  width: number;
  height: number;
}

function createScanRegions(width: number, height: number): ScanRegion[] {
  const regions: ScanRegion[] = [{ left: 0, top: 0, width, height }];
  const keys = new Set(["0:0:" + width + ":" + height]);

  const addRegion = (left: number, top: number, regionWidth: number, regionHeight: number) => {
    const normalized: ScanRegion = {
      left: Math.max(0, Math.floor(left)),
      top: Math.max(0, Math.floor(top)),
      width: Math.min(width - Math.max(0, Math.floor(left)), Math.ceil(regionWidth)),
      height: Math.min(height - Math.max(0, Math.floor(top)), Math.ceil(regionHeight)),
    };
    if (normalized.width < 48 || normalized.height < 48) return;
    const key = `${normalized.left}:${normalized.top}:${normalized.width}:${normalized.height}`;
    if (!keys.has(key)) {
      keys.add(key);
      regions.push(normalized);
    }
  };

  for (let divisions = 2; divisions <= 4; divisions += 1) {
    const cellWidth = width / divisions;
    const cellHeight = height / divisions;
    const overlapX = cellWidth * 0.16;
    const overlapY = cellHeight * 0.16;

    for (let column = 0; column < divisions; column += 1) {
      const left = column * cellWidth - overlapX;
      const regionWidth = cellWidth + overlapX * 2;
      addRegion(left, 0, regionWidth, height);
    }

    for (let row = 0; row < divisions; row += 1) {
      const top = row * cellHeight - overlapY;
      const regionHeight = cellHeight + overlapY * 2;
      addRegion(0, top, width, regionHeight);
    }

    for (let row = 0; row < divisions; row += 1) {
      for (let column = 0; column < divisions; column += 1) {
        addRegion(
          column * cellWidth - overlapX,
          row * cellHeight - overlapY,
          cellWidth + overlapX * 2,
          cellHeight + overlapY * 2,
        );
      }
    }
  }

  return regions;
}
