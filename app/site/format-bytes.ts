const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

/** "463 KB" or "4.8 MB", always in Latin digits and never split over two lines. */
export function formatBytes(bytes: number): string {
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / KB))}\u00a0KB`;
  const [value, unit] = bytes < GB ? [bytes / MB, "MB"] : [bytes / GB, "GB"];
  const text = value.toFixed(value < 100 ? 1 : 0).replace(/\.0$/, "");
  return `${text}\u00a0${unit}`;
}
