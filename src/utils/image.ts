export interface ProcessedLabelImage {
  /** Base64 string without data URL prefix (max 1600px JPEG) for Gemini API */
  base64: string;
  /** Data URL of the max-1600px JPEG for screen preview */
  previewUrl: string;
  /** Small 160px JPEG Data URL for localStorage history */
  thumbnailUrl: string;
  mimeType: "image/jpeg";
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode image."));
    };
    img.src = objectUrl;
  });
}

function renderResizedJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  const { naturalWidth, naturalHeight } = img;
  let width = naturalWidth;
  let height = naturalHeight;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDimension) / width));
      width = maxDimension;
    } else {
      width = Math.max(1, Math.round((width * maxDimension) / height));
      height = maxDimension;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable.");
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function processLabelImage(file: File): Promise<ProcessedLabelImage> {
  const img = await loadImageFromFile(file);
  const previewUrl = renderResizedJpeg(img, 1600, 0.85);
  const thumbnailUrl = renderResizedJpeg(img, 160, 0.72);
  const base64 = previewUrl.split(",")[1] ?? "";

  return {
    base64,
    previewUrl,
    thumbnailUrl,
    mimeType: "image/jpeg",
  };
}
