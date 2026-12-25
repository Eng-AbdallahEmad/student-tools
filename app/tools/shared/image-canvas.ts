import { JobError } from "./job-error";

// Opening and drawing images in a worker, for every image tool. A phone that is
// low on memory fails here, and that must not look like a damaged image or like
// a browser that is too old.

export type Canvas = OffscreenCanvas;

/**
 * Is this browser too old? Only a missing feature gives "unsupported", so this
 * runs once, before the first image (see runImageJob).
 */
export function requireSupport() {
  if (
    typeof createImageBitmap !== "function" ||
    typeof OffscreenCanvas !== "function" ||
    typeof OffscreenCanvas.prototype.convertToBlob !== "function" ||
    !new OffscreenCanvas(1, 1).getContext("2d")
  ) {
    throw new JobError("unsupported");
  }
}

/** Safari also returns no context when its memory for canvases is full. */
export function contextOf(
  canvas: Canvas,
  options?: CanvasRenderingContext2DSettings,
): OffscreenCanvasRenderingContext2D {
  const context = canvas.getContext("2d", options);
  if (!context) throw new JobError("failed");
  return context;
}

export function drawn(
  source: ImageBitmap | Canvas,
  width: number,
  height: number,
): Canvas {
  const canvas = new OffscreenCanvas(width, height);
  // Every canvas is read back several times, so keep it out of the GPU.
  const context = contextOf(canvas, { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

/** Gives the memory back now, not when the browser gets to it. */
export function release(canvas: Canvas) {
  canvas.width = 0;
  canvas.height = 0;
}

async function canRead(file: Blob): Promise<boolean> {
  try {
    await file.slice(0, 16).arrayBuffer();
    await file.slice(-16).arrayBuffer();
    return true;
  } catch {
    return false;
  }
}

/** An open image needs as much memory as a canvas of the same dimensions. */
function hasRoomFor({ width, height }: { width: number; height: number }) {
  try {
    const canvas = new OffscreenCanvas(width, height);
    const context = contextOf(canvas, { willReadFrequently: true });
    context.fillRect(width - 1, height - 1, 1, 1);
    const { data } = context.getImageData(width - 1, height - 1, 1, 1);
    release(canvas);
    return data[3] === 255;
  } catch {
    return false;
  }
}

/**
 * Why a decoder gave nothing. It does not say, and a phone without memory must
 * not blame the photo.
 */
export const whyNotOpened = (dimensions: { width: number; height: number }) =>
  new JobError(hasRoomFor(dimensions) ? "damaged" : "failed");

/**
 * The browser gives one error for every image that it cannot open, so this finds
 * out why. Pass the dimensions from the first bytes of the file. Without them,
 * the image was open before, so it cannot be damaged.
 */
export async function openImage(
  file: Blob,
  dimensions?: { width: number; height: number },
): Promise<ImageBitmap> {
  try {
    // Without options, this applies the EXIF rotation and converts colors.
    return await createImageBitmap(file);
  } catch {
    if (!(await canRead(file))) throw new JobError("unreadable");
    throw dimensions ? whyNotOpened(dimensions) : new JobError("failed");
  }
}
