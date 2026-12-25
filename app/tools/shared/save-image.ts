import { contextOf, type Canvas } from "./image-canvas";
import { mimeTypes, type ImageInfo, type ImageType } from "./image-info";
import { maxResultPixels } from "./limits";

// Turning a canvas into a file, for every image tool. Runs in a worker.

export interface EncodedImage {
  blob: Blob;
  bytes: number;
  type: ImageType;
  width: number;
  height: number;
}

/** For tools in which the student does not choose a quality. */
export const goodQuality = 0.92;

export async function encodeCanvas(
  canvas: Canvas,
  type: ImageType,
  quality = goodQuality,
): Promise<EncodedImage> {
  const { width, height } = canvas;
  const blob = await canvas.convertToBlob({ type: mimeTypes[type], quality });
  return { blob, type, width, height, bytes: blob.size };
}

/** Safari opens WebP but cannot save it. It gives a PNG and no error. */
export async function canSaveWebp(): Promise<boolean> {
  const canvas = new OffscreenCanvas(1, 1);
  canvas.getContext("2d"); // Without a context there is nothing to save.
  const { blob } = await encodeCanvas(canvas, "webp", 0.8);
  return blob.type === mimeTypes.webp;
}

/** True when at least one pixel lets the background through. */
export function hasTransparency(canvas: Canvas): boolean {
  const context = contextOf(canvas, { willReadFrequently: true });
  const rows = 256;
  for (let y = 0; y < canvas.height; y += rows) {
    const height = Math.min(rows, canvas.height - y);
    const { data } = context.getImageData(0, y, canvas.width, height);
    for (let alpha = 3; alpha < data.length; alpha += 4) {
      if (data[alpha] !== 255) return true;
    }
  }
  return false;
}

/**
 * JPG has no transparency, and without this those parts become black. Every
 * tool calls it before it saves, and tells the student when it was needed.
 */
export function whitenFor(
  type: ImageType,
  canvas: Canvas,
  { mayBeTransparent }: ImageInfo,
): boolean {
  if (type !== "jpg" || !mayBeTransparent || !hasTransparency(canvas)) {
    return false;
  }
  const context = contextOf(canvas, { willReadFrequently: true });
  context.save();
  context.resetTransform();
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.restore();
  return true;
}

/** The type that is closest to the wanted one and that loses nothing. */
export async function savableType(
  wanted: ImageType,
  canvas: Canvas,
  mayBeTransparent: boolean,
): Promise<ImageType> {
  if (wanted !== "webp" || (await canSaveWebp())) return wanted;
  return mayBeTransparent && hasTransparency(canvas) ? "png" : "jpg";
}

/** Dimensions that every phone can draw, with the same proportions. */
export function drawable(
  width: number,
  height: number,
  mostPixels = maxResultPixels,
) {
  const fit = Math.min(1, Math.sqrt(mostPixels / (width * height)));
  return {
    width: Math.max(1, Math.floor(width * fit)),
    height: Math.max(1, Math.floor(height * fit)),
  };
}
