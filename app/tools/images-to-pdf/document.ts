import { degrees, PDFDocument } from "pdf-lib";

import type { Layout } from "./plan";

/** One image, as a JPG, on one page. */
export interface ImagePage {
  jpg: Blob;
  /** Quarter turns to the right, from 0 to 3. */
  turns: number;
  layout: Layout;
}

/** Makes one PDF. Runs in a worker. The JPG files go in as they are. */
export async function writePdf(
  pages: ImagePage[],
  onProgress: (share: number) => void = () => {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  for (const [index, { jpg, turns, layout }] of pages.entries()) {
    const image = await doc.embedJpg(await jpg.arrayBuffer());
    const page = doc.addPage([layout.page.width, layout.page.height]);
    const { x, y, width, height } = layout.image;
    // pdf-lib turns an image around its own corner, to the left. So the corner
    // has to be where the turned image starts.
    const upright = turns % 2 === 0;
    page.drawImage(image, {
      x: turns === 2 || turns === 3 ? x + width : x,
      y: turns === 1 || turns === 2 ? y + height : y,
      width: upright ? width : height,
      height: upright ? height : width,
      rotate: degrees(-90 * turns),
    });
    onProgress((index + 1) / pages.length);
  }
  return doc.save({ addDefaultPage: false, objectsPerTick: Infinity });
}
