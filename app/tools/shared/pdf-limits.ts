/**
 * The most that one PDF job may hold, over all files. The files, their parts
 * and the result are in memory together, so a weak phone needs several times
 * the bytes. All of this is a cautious choice, not a measurement on real phones.
 */
export const pdfLimits = {
  /** The chosen PDF files together. Also the most that images aim for. */
  bytes: 50_000_000,
  /** Pages of the chosen PDF files together. */
  pages: 500,
  /** Images for one PDF. Each has its own limits too (see limits.ts). */
  images: 100,
};
