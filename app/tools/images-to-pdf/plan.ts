import type { Goal } from "../image-compress/goal";
import type { ImageInfo } from "../shared/image-info";
import { pdfLimits } from "../shared/pdf-limits";

// What a page looks like, and how much each image may weigh. No browser needed.

export const pageChoices = ["a4-margins", "a4", "image"] as const;
export type PageChoice = (typeof pageChoices)[number];

export const qualityChoices = ["clear", "small"] as const;
export type QualityChoice = (typeof qualityChoices)[number];

/** In points. 72 of them are 2.54 cm. */
const a4 = { short: 595.28, long: 841.89 };
/** 1 cm, which every printer can leave free. */
const margin = 28.35;

/** The place of an image on its page, measured from the bottom left corner. */
export interface Layout {
  page: { width: number; height: number };
  /** The corners of the image after it was turned. */
  image: { x: number; y: number; width: number; height: number };
}

/**
 * The image as large as the page allows, in the middle. A wide image gets a
 * wide page, so nobody has to turn the phone or the paper.
 */
export function layoutOf(
  image: { width: number; height: number },
  choice: PageChoice,
): Layout {
  const isWide = image.width > image.height;
  const sheet = isWide
    ? { width: a4.long, height: a4.short }
    : { width: a4.short, height: a4.long };
  const space = choice === "a4-margins" ? margin : 0;
  const scale = Math.min(
    (sheet.width - 2 * space) / image.width,
    (sheet.height - 2 * space) / image.height,
  );
  const width = image.width * scale;
  const height = image.height * scale;
  if (choice === "image") {
    return { page: { width, height }, image: { x: 0, y: 0, width, height } };
  }
  return {
    page: sheet,
    image: {
      x: (sheet.width - width) / 2,
      y: (sheet.height - height) / 2,
      width,
      height,
    },
  };
}

/** The dimensions after some quarter turns. */
export const turned = (
  { width, height }: { width: number; height: number },
  turns: number,
) => (turns % 2 === 0 ? { width, height } : { width: height, height: width });

const mostBytes: Record<QualityChoice, number> = {
  clear: 1_000_000,
  small: 250_000,
};

/** What one image may weigh, so that all of them stay under the limit. */
export const bytesFor = (quality: QualityChoice, images: number) =>
  Math.min(mostBytes[quality], Math.floor(pdfLimits.bytes / images));

/**
 * The goal for one image. "Small" is always well below "clear", also when the
 * image is a small one already.
 *
 * It is always made again as a JPG: that takes out the place and time that a
 * camera hides in a photo, and every PDF program reads it. A small JPG must not
 * become larger by that.
 */
export function goalFor(
  file: { bytes: number },
  info: ImageInfo,
  quality: QualityChoice,
  images: number,
): Goal {
  const isJpg = info.type === "jpg" && !info.heic;
  const most = bytesFor("clear", images);
  const clear = isJpg ? Math.min(most, file.bytes) : most;
  const small = Math.min(bytesFor("small", images), Math.floor(clear / 2));
  return { by: "size", bytes: quality === "clear" ? clear : small };
}
