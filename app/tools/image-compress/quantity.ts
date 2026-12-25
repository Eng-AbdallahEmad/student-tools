/** Bubbles are whole percents, but a file is never shown as nothing at all. */
function percent(part: number, whole: number): number {
  return Math.min(100, Math.max(1, Math.round((part / whole) * 100)));
}

/** The bubbles that fit in the wanted size. Rounded down, never in our favor. */
export function targetBubbles(
  targetBytes: number,
  originalBytes: number,
): number {
  return Math.min(100, Math.floor((targetBytes / originalBytes) * 100));
}

/** What is left of the original, and how much of that is above the target. */
export function resultBubbles(sizes: {
  original: number;
  result: number;
  target: number;
}): { left: number; over: number; smallerBy: number } {
  const left = percent(sizes.result, sizes.original);
  const missed = sizes.result > sizes.target;
  const over = missed
    ? Math.max(1, left - targetBubbles(sizes.target, sizes.original))
    : 0;
  return { left, over, smallerBy: 100 - left };
}

/** Bubbles above the limit, up to three more rows on a phone. */
export function excessBubbles(bytes: number, limit: number): number {
  return Math.min(60, Math.max(1, Math.round((bytes / limit) * 100) - 100));
}
