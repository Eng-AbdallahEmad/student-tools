/**
 * The largest image this tool opens. Pixels matter most: an open image takes
 * about 4 bytes of memory for each pixel, whatever the size of its file.
 * Both numbers come from tests on real phones (see "Phone test" in README.md).
 * The tool cannot go live while one of them is null (see the test).
 */
export const maxPixels: number | null = null;
export const maxInputBytes: number | null = null;

/**
 * The largest result, in pixels. Safari before iOS 18 refuses a larger canvas,
 * so a bigger photo gets smaller dimensions, and the result says so.
 */
export const maxResultPixels = 4096 * 4096;
