/**
 * The most that one job may hold, over all files. The files, their parts and
 * the result are in memory together, so a weak phone needs several times the
 * bytes. Both numbers are a cautious choice, not a measurement on real phones.
 */
export const pdfLimits = { bytes: 50_000_000, pages: 500 };
