const units = ["KB", "MB", "GB"];

function format(value: number, unit: number, decimals: number): string {
  const text = value.toFixed(decimals);
  const short = decimals > 0 ? text.replace(/\.?0+$/, "") : text;
  return `${short}\u00a0${units[unit]}`;
}

/**
 * "463 KB" or "4.8 MB", always in Latin digits and never split over two lines.
 *
 * Pass the sizes it is compared with on screen: "500 KB" must not stand next to
 * a limit of "500 KB" when one of them is really larger. Then it gets the
 * decimals that show the difference.
 */
export function formatBytes(
  bytes: number,
  comparedWith: number[] = [],
): string {
  let value = bytes / 1024;
  let unit = 0;
  const usual = () => (unit === 0 || value >= 99.95 ? 0 : 1);
  while (unit < units.length - 1 && Number(value.toFixed(usual())) >= 1024) {
    value /= 1024;
    unit += 1;
  }
  if (unit === 0) value = Math.max(1, value);

  const others = comparedWith
    .filter((other) => other !== bytes)
    .map((other) => formatBytes(other));
  for (let decimals = usual(); decimals < 3; decimals += 1) {
    const text = format(value, unit, decimals);
    if (!others.includes(text)) return text;
  }
  return format(value, unit, 3);
}
