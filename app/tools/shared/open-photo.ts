// The decoder is LGPL. It stays its own file, unmodified, and this gives only
// its address (see public/licenses/libheif.txt).
import decoderUrl from "libheif-js/libheif-wasm/libheif-bundle.mjs?url";

import {
  contextOf,
  openImage,
  release,
  whyNotOpened,
  type Canvas,
} from "./image-canvas";
import type { ImageInfo } from "./image-info";
import { JobError } from "./job-error";

// Opening a photo that can be HEIC. Safari has its own decoder. Every other
// browser loads one, of about 0.7 MB, and only when a HEIC photo needs it.

/** The part of libheif-js that is used here. */
interface HeifImage {
  get_width(): number;
  get_height(): number;
  is_primary(): boolean;
  display(target: ImageData, done: (data: ImageData | null) => void): void;
}
interface Heif {
  HeifDecoder: new () => { decode(file: ArrayBuffer): HeifImage[] };
}

/** On a slow connection the decoder can take longer than one quiet minute. */
const longestLoad = 180_000;

async function loadDecoder(stillThere: () => void): Promise<Heif> {
  let start: () => Heif | Promise<Heif>;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const beat = setInterval(stillThere, 10_000);
  try {
    const tooLong = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("slow")), longestLoad);
    });
    const loaded = import(/* @vite-ignore */ decoderUrl) as Promise<{
      default: typeof start;
    }>;
    ({ default: start } = await Promise.race([loaded, tooLong]));
  } catch {
    throw new JobError("decoder");
  } finally {
    clearInterval(beat);
    clearTimeout(timer);
  }
  // It is here now. If it cannot start, that is the memory of this phone.
  return start();
}

/** The photo in the colors of the web, which is what every canvas has. */
function draw(photo: HeifImage, wideColor: boolean): Promise<Canvas> {
  const width = photo.get_width();
  const height = photo.get_height();
  // The decoder gives the numbers as they are in the file. Most iPhone photos
  // are Display P3, and the browser converts them when it knows that.
  // A browser that does not know the option shows slightly paler colors.
  const pixels = new ImageData(
    width,
    height,
    wideColor ? { colorSpace: "display-p3" } : undefined,
  );
  return new Promise((resolve, reject) => {
    photo.display(pixels, (data) => {
      if (!data) {
        reject(whyNotOpened({ width, height }));
        return;
      }
      try {
        const canvas = new OffscreenCanvas(width, height);
        const context = contextOf(canvas, { willReadFrequently: true });
        context.putImageData(pixels, 0, 0);
        resolve(canvas);
      } catch {
        reject(new JobError("failed"));
      }
    });
  });
}

export async function openPhoto(
  file: Blob,
  info: ImageInfo,
  stillThere: () => void,
): Promise<ImageBitmap | Canvas> {
  if (!info.heic) return openImage(file, info);
  try {
    return await createImageBitmap(file);
  } catch {
    // No decoder in this browser, or a damaged photo. libheif tells which.
  }
  let bytes: ArrayBuffer;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    throw new JobError("unreadable");
  }
  const { HeifDecoder } = await loadDecoder(stillThere);
  stillThere();
  const photos = new HeifDecoder().decode(bytes);
  const photo = photos.find((image) => image.is_primary()) ?? photos.at(0);
  if (!photo) throw whyNotOpened(info);
  return draw(photo, info.heic.wideColor);
}

/** Gives the memory back now, not when the browser gets to it. */
export function closePhoto(photo: ImageBitmap | Canvas) {
  if (photo instanceof ImageBitmap) photo.close();
  else release(photo);
}
