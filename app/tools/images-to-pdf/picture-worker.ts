import { drawn, release } from "../shared/image-canvas";
import type { ImageInfo } from "../shared/image-info";
import { closePhoto, openPhoto } from "../shared/open-photo";
import { encodeCanvas, whitenFor } from "../shared/save-image";
import { serveImageJob } from "../shared/serve-image-job";

export interface PictureRequest {
  file: Blob;
  info: ImageInfo;
  /** The longer side, in pixels. */
  size: number;
}

export interface Picture {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * A small picture for the list. The browser could show the file itself, but it
 * cannot open HEIC, and thirty open photos are too much for a phone.
 */
serveImageJob<PictureRequest, Picture>(async ({ file, info, size }) => {
  const photo = await openPhoto(file, info, () => {});
  const scale = Math.min(1, size / Math.max(photo.width, photo.height));
  const small = drawn(
    photo,
    Math.max(1, Math.round(photo.width * scale)),
    Math.max(1, Math.round(photo.height * scale)),
  );
  const { width, height } = photo;
  closePhoto(photo);
  whitenFor("jpg", small, info);
  const { blob } = await encodeCanvas(small, "jpg", 0.8);
  release(small);
  return { blob, width, height };
});
