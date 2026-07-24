const SUPPORTED_IMAGE_EXTENSION = /\.(?:bmp|gif|jpe?g|png|webp)$/i;

export function isSupportedImageFile(file: File): boolean {
  return file.type.startsWith("image/") || SUPPORTED_IMAGE_EXTENSION.test(file.name);
}

export async function fileToImageData(file: File): Promise<ImageData> {
  if (!isSupportedImageFile(file)) {
    throw new Error("対応している画像ファイルを選択してください。");
  }

  try {
    const bitmap = await createImageBitmap(file);
    try {
      return drawImageToData(bitmap, bitmap.width, bitmap.height);
    } finally {
      bitmap.close();
    }
  } catch {
    return loadWithImageElement(file);
  }
}

function drawImageToData(
  source: CanvasImageSource,
  width: number,
  height: number,
): ImageData {
  if (width < 1 || height < 1) {
    throw new Error("画像のサイズを読み取れませんでした。");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("画像を解析するための領域を作成できませんでした。");
  }
  context.drawImage(source, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

async function loadWithImageElement(file: File): Promise<ImageData> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("画像を読み込めませんでした。"));
      image.src = objectUrl;
    });
    return drawImageToData(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
