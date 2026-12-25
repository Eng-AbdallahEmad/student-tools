import { drawn, release } from "../shared/image-canvas";
import type { SavedImage } from "../shared/image-file";
import type { ImageInfo, ImageType } from "../shared/image-info";
import { closePhoto, openPhoto } from "../shared/open-photo";
import {
  drawable,
  encodeCanvas,
  savableType,
  whitenFor,
} from "../shared/save-image";

export async function convertImage(
  { file, info, to }: { file: Blob; info: ImageInfo; to: ImageType },
  onProgress: (share: number) => void,
): Promise<SavedImage> {
  onProgress(0);
  const photo = await openPhoto(file, info, () => onProgress(0.1));
  const original = { width: photo.width, height: photo.height };
  onProgress(0.5);
  const { width, height } = drawable(original.width, original.height);
  const canvas = drawn(photo, width, height);
  closePhoto(photo);

  const type = await savableType(to, canvas, info.mayBeTransparent);
  const whitened = whitenFor(type, canvas, info);
  onProgress(0.7);
  const image = await encodeCanvas(canvas, type);
  release(canvas);
  return { ...image, original, wanted: original, whitened };
}
