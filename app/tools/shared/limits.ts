import { shownSize, type FileCheck } from "./image-info";

/**
 * The largest image that a tool opens. Pixels matter most: an open image takes
 * about 4 bytes of memory for each pixel, whatever the size of its file.
 * Both numbers are a cautious choice, not a measurement on real phones.
 * The half is for iPhones: their "24 MP" photos are 5712×4284, or 24.47 MP.
 */
export const maxPixels = 24_500_000;
export const maxInputBytes = 25_000_000;

/**
 * The largest result, in pixels. Safari before iOS 18 refuses a larger canvas,
 * so a bigger photo gets smaller dimensions, and the result says so.
 */
export const maxResultPixels = 4096 * 4096;

/** The limit that a file is over. */
export type OverLimit =
  | { by: "bytes"; limit: number }
  | { by: "pixels"; limit: number; width: number; height: number };

export function overLimit(bytes: number, check: FileCheck): OverLimit | null {
  if (bytes > maxInputBytes) return { by: "bytes", limit: maxInputBytes };
  if (check.ok) {
    const { width, height } = shownSize(check.info);
    if (width * height > maxPixels) {
      return { by: "pixels", limit: maxPixels, width, height };
    }
  }
  return null;
}
