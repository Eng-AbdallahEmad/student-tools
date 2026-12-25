import { drawn, release } from "../shared/image-canvas";
import type { SavedImage } from "../shared/image-file";
import type { ImageInfo } from "../shared/image-info";
import { closePhoto, openPhoto } from "../shared/open-photo";
import { encodeCanvas, savableType, whitenFor } from "../shared/save-image";
import { planSize, type Goal } from "./plan";

export interface Resized extends SavedImage {
  enlarged: boolean;
  capped: boolean;
}

/** Null when the image already has these dimensions, and a type to keep. */
export async function resizeImage(
  { file, info, goal }: { file: Blob; info: ImageInfo; goal: Goal },
  onProgress: (share: number) => void,
): Promise<Resized | null> {
  const photo = await openPhoto(file, info, () => onProgress(0));
  const original = { width: photo.width, height: photo.height };
  const redraw = info.heic !== undefined;
  const plan = planSize(goal, original, redraw);
  const { width, height, enlarged, capped } = plan;
  const same = width === original.width && height === original.height;
  if (same && !redraw) {
    closePhoto(photo);
    return null;
  }
  onProgress(0.5);
  const canvas = drawn(photo, width, height);
  closePhoto(photo);
  onProgress(0.7);
  const type = await savableType(info.type, canvas, info.mayBeTransparent);
  const whitened = whitenFor(type, canvas, info);
  const image = await encodeCanvas(canvas, type);
  release(canvas);
  return { ...image, original, whitened, enlarged, capped };
}
