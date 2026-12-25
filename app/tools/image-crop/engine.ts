import { contextOf, release } from "../shared/image-canvas";
import type { SavedImage } from "../shared/image-file";
import type { ImageInfo } from "../shared/image-info";
import { closePhoto, openPhoto } from "../shared/open-photo";
import {
  drawable,
  encodeCanvas,
  savableType,
  whitenFor,
} from "../shared/save-image";
import { turnedSize, type Frame, type Size, type Turns } from "./frame";

export interface CropRequest {
  file: Blob;
  info: ImageInfo;
  /** Null makes a small copy of the whole image, for the editor. */
  cut: { frame: Frame; turns: Turns } | null;
}

/** Large enough to look sharp with some zoom, small enough for any phone. */
const previewPixels = 1600 * 1600;

/** Puts the turned image where it would be, so the canvas can draw a part. */
function turn(
  context: OffscreenCanvasRenderingContext2D,
  { width, height }: Size,
  turns: Turns,
) {
  if (turns === 1) context.translate(height, 0);
  if (turns === 2) context.translate(width, height);
  if (turns === 3) context.translate(0, width);
  context.rotate((turns * Math.PI) / 2);
}

export async function cropImage(
  { file, info, cut }: CropRequest,
  onProgress: (share: number) => void,
): Promise<SavedImage> {
  const photo = await openPhoto(file, info, () => onProgress(0));
  const original = { width: photo.width, height: photo.height };
  onProgress(0.5);
  const turns = cut?.turns ?? 0;
  const frame = cut?.frame ?? { x: 0, y: 0, ...turnedSize(original, turns) };
  const { width, height } = drawable(
    frame.width,
    frame.height,
    cut ? undefined : previewPixels,
  );

  const canvas = new OffscreenCanvas(width, height);
  const context = contextOf(canvas, { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.scale(width / frame.width, height / frame.height);
  context.translate(-frame.x, -frame.y);
  turn(context, original, turns);
  context.drawImage(photo, 0, 0);
  closePhoto(photo);
  onProgress(0.7);

  const type = await savableType(info.type, canvas, info.mayBeTransparent);
  const whitened = whitenFor(type, canvas, info);
  const image = await encodeCanvas(canvas, type);
  release(canvas);
  const wanted = { width: frame.width, height: frame.height };
  return { ...image, original, wanted, whitened };
}
