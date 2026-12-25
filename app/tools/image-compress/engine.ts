import { mimeTypes, type ImageInfo, type ImageType } from "../shared/image-info";
import { JobError } from "../shared/job-error";
import type { Goal } from "./goal";
import { maxResultPixels } from "./limits";
import {
  maxTries,
  searchUnderTarget,
  type Attempt,
  type Clarity,
} from "./search";

// The part that needs a browser. It runs in the worker, and also in the scripts
// that compare quality, so both use exactly the same code.

export interface Version extends Attempt {
  blob: Blob;
  type: ImageType;
}

export interface Compressed extends Version {
  /** Dimensions of the original as people see it, after EXIF rotation. */
  original: { width: number; height: number };
}

type Canvas = OffscreenCanvas;

function drawn(
  source: ImageBitmap | Canvas,
  width: number,
  height: number,
): Canvas {
  const canvas = new OffscreenCanvas(width, height);
  // Every canvas is read back several times, so keep it out of the GPU.
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new JobError("unsupported");
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

/** Gives the memory back now, not when the browser gets to it. */
function release(canvas: Canvas) {
  canvas.width = 0;
  canvas.height = 0;
}

/** Fails early and clearly on browsers that are too old for this tool. */
export function requireSupport() {
  if (
    typeof createImageBitmap !== "function" ||
    typeof OffscreenCanvas !== "function" ||
    typeof OffscreenCanvas.prototype.convertToBlob !== "function"
  ) {
    throw new JobError("unsupported");
  }
}

export async function openImage(file: Blob): Promise<ImageBitmap> {
  try {
    // Without options, this applies the EXIF rotation and converts colors.
    return await createImageBitmap(file);
  } catch {
    throw new JobError("damaged");
  }
}

/** True when at least one pixel lets the background through. */
function hasTransparency(canvas: Canvas): boolean {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return true;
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

async function encodeCanvas(
  canvas: Canvas,
  type: ImageType,
  quality: number,
): Promise<Version> {
  const { width, height } = canvas;
  const blob = await canvas.convertToBlob({ type: mimeTypes[type], quality });
  return { blob, type, width, height, bytes: blob.size };
}

/** Safari opens WebP but cannot save it. It gives a PNG and no error. */
async function canSaveWebp(): Promise<boolean> {
  const canvas = new OffscreenCanvas(1, 1);
  canvas.getContext("2d"); // Without a context there is nothing to save.
  const { blob } = await encodeCanvas(canvas, "webp", 0.8);
  return blob.type === mimeTypes.webp;
}

/** JPG when nothing is lost by it. A transparent image never becomes a JPG. */
async function resultType(type: ImageType, canvas: () => Canvas, info: ImageInfo) {
  if (type === "jpg") return "jpg";
  if (type === "webp" && (await canSaveWebp())) return "webp";
  return info.mayBeTransparent && hasTransparency(canvas()) ? "png" : "jpg";
}

export async function compressImage({
  file,
  info,
  goal,
  clarity,
  onProgress,
}: {
  file: Blob;
  info: ImageInfo;
  goal: Goal;
  clarity: Clarity;
  /** From 0 to 1. It counts the steps that are finished, never a guess. */
  onProgress?: (share: number) => void;
}): Promise<Compressed> {
  // Opening the file takes about as long as two encodings.
  const steps = 2 + (goal.by === "quality" ? 1 : maxTries);
  let finished = 0;
  const advance = (count: number) => {
    finished += count;
    onProgress?.(finished / steps);
  };

  const bitmap = await openImage(file);
  const original = { width: bitmap.width, height: bitmap.height };
  const fit = Math.min(
    1,
    Math.sqrt(maxResultPixels / (original.width * original.height)),
  );
  const width = Math.max(1, Math.floor(original.width * fit));
  const height = Math.max(1, Math.floor(original.height * fit));
  const full = drawn(bitmap, width, height);
  bitmap.close();
  const type = await resultType(info.type, () => full, info);
  advance(2);

  const encode = async (w: number, h: number, quality: number) => {
    const isFull = w === width && h === height;
    const canvas = isFull ? full : drawn(full, w, h);
    const version = await encodeCanvas(canvas, type, quality);
    if (!isFull) release(canvas);
    advance(1);
    return version;
  };

  const version =
    goal.by === "quality"
      ? await encode(width, height, goal.percent / 100)
      : await searchUnderTarget({
          width,
          height,
          targetBytes: goal.bytes,
          clarity,
          lossless: type === "png",
          encode,
        });
  release(full);
  return { ...version, original };
}

const strip = { width: 640, height: 230 };

/**
 * The part with the most sharp edges, because that is usually writing. Returns
 * its place as shares of the whole, so it fits every version of the image.
 */
function busiestStrip(bitmap: ImageBitmap) {
  const { width, height } = bitmap;
  const cutWidth = Math.min(
    strip.width,
    width,
    (height * strip.width) / strip.height,
  );
  const cutHeight = (cutWidth * strip.height) / strip.width;

  const scale = Math.min(1, 1200 / Math.max(width, height));
  const small = drawn(
    bitmap,
    Math.max(1, Math.round(width * scale)),
    Math.max(1, Math.round(height * scale)),
  );
  const context = small.getContext("2d", { willReadFrequently: true });
  if (!context) throw new JobError("unsupported");
  const { data } = context.getImageData(0, 0, small.width, small.height);

  // Edges in each cell of a grid. A strip is a few cells wide and high.
  const across = Math.max(1, Math.round((width / cutWidth) * 4));
  const down = Math.max(1, Math.round((height / cutHeight) * 4));
  const cells = new Float64Array(across * down);
  for (let y = 0; y < small.height; y += 1) {
    const row = Math.min(down - 1, Math.floor((y / small.height) * down));
    for (let x = 1; x < small.width; x += 1) {
      const at = (y * small.width + x) * 4;
      const edge = Math.abs(data[at + 1] - data[at - 3]);
      if (edge < 40) continue; // Noise and soft shadows.
      const column = Math.min(
        across - 1,
        Math.floor((x / small.width) * across),
      );
      cells[row * across + column] += edge;
    }
  }
  release(small);

  let best = { sum: -1, column: 0, row: 0 };
  const wide = Math.min(4, across);
  const high = Math.min(4, down);
  for (let row = 0; row + high <= down; row += 1) {
    for (let column = 0; column + wide <= across; column += 1) {
      let sum = 0;
      for (let r = row; r < row + high; r += 1) {
        for (let c = column; c < column + wide; c += 1) {
          sum += cells[r * across + c];
        }
      }
      if (sum > best.sum) best = { sum, column, row };
    }
  }
  return {
    x: Math.min(best.column / across, 1 - cutWidth / width),
    y: Math.min(best.row / down, 1 - cutHeight / height),
    width: cutWidth / width,
    height: cutHeight / height,
  };
}

/** The same part of each version, at the same size. PNG, so nothing is lost. */
export async function sameStrips(versions: Blob[]): Promise<Blob[]> {
  const strips: Blob[] = [];
  let place: ReturnType<typeof busiestStrip> | undefined;
  for (const version of versions) {
    const bitmap = await openImage(version);
    place ??= busiestStrip(bitmap);
    const canvas = new OffscreenCanvas(strip.width, strip.height);
    const context = canvas.getContext("2d");
    if (!context) throw new JobError("unsupported");
    context.imageSmoothingQuality = "high";
    context.drawImage(
      bitmap,
      place.x * bitmap.width,
      place.y * bitmap.height,
      place.width * bitmap.width,
      place.height * bitmap.height,
      0,
      0,
      strip.width,
      strip.height,
    );
    bitmap.close();
    strips.push(await canvas.convertToBlob({ type: mimeTypes.png }));
  }
  return strips;
}
