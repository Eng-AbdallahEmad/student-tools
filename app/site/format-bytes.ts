const units = ["KB", "MB", "GB"];

// One KB is 1000 bytes on the whole site. Some portals count 1024, but a file
// that is under a limit in this meaning is under it in both.
const step = 1000;

function inUnit(bytes: number, unit: number, decimals?: number): string {
  const value = bytes / step ** (unit + 1);
  const digits = decimals ?? (unit === 0 || value >= 99.95 ? 0 : 1);
  const text = (unit === 0 ? Math.max(1, value) : value).toFixed(digits);
  const short = digits > 0 ? text.replace(/\.?0+$/, "") : text;
  return `${short}\u00a0${units[unit]}`;
}

/** The largest unit in which the size does not round up to 1000. */
function usualUnit(bytes: number): number {
  let unit = 0;
  while (
    unit < units.length - 1 &&
    Number.parseFloat(inUnit(bytes, unit)) >= step
  ) {
    unit += 1;
  }
  return unit;
}

/**
 * Sizes that stand together on one screen, in the same order. Two different
 * sizes never look equal: when they would, both move to the same smaller unit,
 * so "1 MB" beside "1 MB" becomes "1000.4 KB" beside "1000 KB".
 */
export function formatSizes(sizes: number[]): string[] {
  const texts = sizes.map((bytes) => inUnit(bytes, usualUnit(bytes)));
  return sizes.map((bytes, index) => {
    const clash = sizes.filter((_, other) => texts[other] === texts[index]);
    if (clash.every((other) => other === bytes)) return texts[index];

    const distinct = new Set(clash).size;
    const tells = (unit: number, decimals?: number) =>
      new Set(clash.map((other) => inUnit(other, unit, decimals))).size ===
      distinct;

    for (let unit = usualUnit(bytes) - 1; unit >= 0; unit -= 1) {
      if (tells(unit)) return inUnit(bytes, unit);
    }
    // One byte is 0.001 KB, so three decimals always show a difference.
    const decimals = [1, 2].find((count) => tells(0, count)) ?? 3;
    return inUnit(bytes, 0, decimals);
  });
}

/** "463 KB" or "4.8 MB", always in Latin digits and never split over two lines. */
export function formatBytes(bytes: number): string {
  return formatSizes([bytes])[0];
}
