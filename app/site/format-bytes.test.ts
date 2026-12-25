import { expect, test } from "vitest";

import { formatBytes, formatSizes } from "./format-bytes";

const KB = 1000;
const MB = 1000 * KB;

test("sizes read the way students see them on their phones", () => {
  expect(formatBytes(463 * KB)).toBe("463\u00a0KB");
  expect(formatBytes(4.8 * MB)).toBe("4.8\u00a0MB");
  expect(formatBytes(50 * MB)).toBe("50\u00a0MB");
  expect(formatBytes(250.4 * MB)).toBe("250\u00a0MB");
  expect(formatBytes(1.4 * 1000 * MB)).toBe("1.4\u00a0GB");
});

test("a size that rounds up to 1000 moves to the next unit", () => {
  expect(formatBytes(999.7 * KB)).toBe("1\u00a0MB");
  expect(formatBytes(999.97 * MB)).toBe("1\u00a0GB");
});

test("two different sizes never look equal, and share one unit", () => {
  const sizes = (...bytes: number[]) =>
    formatSizes(bytes).map((text) => text.replace("\u00a0", " "));

  expect(sizes(499.8 * KB, 500 * KB)).toEqual(["499.8 KB", "500 KB"]);
  expect(sizes(MB + 400, MB)).toEqual(["1000.4 KB", "1000 KB"]);
  expect(sizes(4.79 * MB, 4.82 * MB)).toEqual(["4790 KB", "4820 KB"]);
  expect(sizes(999.97 * MB, 1000 * MB)).toEqual(["999970 KB", "1000000 KB"]);
  // One byte is the smallest possible difference.
  expect(new Set(sizes(MB, MB + 1, MB + 2)).size).toBe(3);
});

test("sizes that already differ, or are equal, keep their usual unit", () => {
  expect(formatSizes([4.8 * MB, 463 * KB, 500 * KB])).toEqual([
    "4.8\u00a0MB",
    "463\u00a0KB",
    "500\u00a0KB",
  ]);
  expect(formatSizes([MB, MB])).toEqual(["1\u00a0MB", "1\u00a0MB"]);
});

test("a tiny file is never 0 KB", () => {
  expect(formatBytes(12)).toBe("1\u00a0KB");
});

test("a size over the wanted size never reads as if it were under it", () => {
  // In units of 1024 this pair would be "493 KB" beside a target of "500 KB".
  expect(formatSizes([505_000, 500_000])).toEqual([
    "505\u00a0KB",
    "500\u00a0KB",
  ]);
});
