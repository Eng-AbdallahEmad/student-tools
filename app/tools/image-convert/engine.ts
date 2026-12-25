import { contextOf, drawn, release, type Canvas } from "../shared/image-canvas";
import type { SavedImage } from "../shared/image-file";
import type { ImageInfo, ImageType } from "../shared/image-info";
import { openPhoto } from "../shared/open-photo";
import {
  drawable,
  encodeCanvas,
  hasTransparency,
  savableType,
} from "../shared/save-image";

export interface Converted extends SavedImage {
  /** Transparent parts became white, because JPG cannot keep them. */
  whitened: boolean;
}

/** JPG has no transparency, and without this those parts become black. */
function whiten(canvas: Canvas) {
  const context = contextOf(canvas, { willReadFrequently: true });
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
}

export async function convertImage(
  { file, info, to }: { file: Blob; info: ImageInfo; to: ImageType },
  onProgress: (share: number) => void,
): Promise<Converted> {
  onProgress(0);
  const photo = await openPhoto(file, info, () => onProgress(0.1));
  const original = { width: photo.width, height: photo.height };
  onProgress(0.5);
  const { width, height } = drawable(original.width, original.height);
  const canvas = drawn(photo, width, height);
  if (photo instanceof ImageBitmap) photo.close();
  else release(photo);

  const type = await savableType(to, canvas, info.mayBeTransparent);
  const whitened =
    type === "jpg" && info.mayBeTransparent && hasTransparency(canvas);
  if (whitened) whiten(canvas);
  onProgress(0.7);
  const image = await encodeCanvas(canvas, type);
  release(canvas);
  return { ...image, original, whitened };
}
