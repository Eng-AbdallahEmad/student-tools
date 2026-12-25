const KB = 1024;

export const targetSizes = [200 * KB, 500 * KB, 1024 * KB];

/** The size the student wants, in bytes, or null for "other size". */
export type TargetBytes = number | null;

export const defaultTargetBytes: TargetBytes = 500 * KB;
