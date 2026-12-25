import { drawn, openImage, release } from "../shared/image-canvas";
import type { SavedImage } from "../shared/image-file";
import type { ImageInfo } from "../shared/image-info";
import { encodeCanvas, savableType } from "../shared/save-image";
import { planSize, type Goal } from "./plan";

export interface Resized extends SavedImage {
  enlarged: boolean;
  capped: boolean;
}

/** Null when the image already has these dimensions. */
export async function resizeImage(
  { file, info, goal }: { file: Blob; info: ImageInfo; goal: Goal },
  onProgress: (share: number) => void,
): Promise<Resized | null> {
  const bitmap = await openImage(file, info);
  const original = { width: bitmap.width, height: bitmap.height };
  const { width, height, enlarged, capped } = planSize(goal, original);
  if (width === original.width && height === original.height) {
    bitmap.close();
    return null;
  }
  onProgress(0.5);
  const canvas = drawn(bitmap, width, height);
  bitmap.close();
  onProgress(0.7);
  const type = await savableType(info.type, canvas, info.mayBeTransparent);
  const image = await encodeCanvas(canvas, type);
  release(canvas);
  return { ...image, original, enlarged, capped };
}
