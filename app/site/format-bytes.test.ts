import { expect, test } from "vitest";

import { formatBytes, formatSizes } from "./format-bytes";

const KB = 1024;
const MB = 1024 * KB;

test("sizes read the way students see them on their phones", () => {
  expect(formatBytes(463 * KB)).toBe("463\u00a0KB");
  expect(formatBytes(4.8 * MB)).toBe("4.8\u00a0MB");
  expect(formatBytes(50 * MB)).toBe("50\u00a0MB");
  expect(formatBytes(250.4 * MB)).toBe("250\u00a0MB");
  expect(formatBytes(1.4 * 1024 * MB)).toBe("1.4\u00a0GB");
});

test("a size that rounds up to 1024 moves to the next unit", () => {
  expect(formatBytes(1023.7 * KB)).toBe("1\u00a0MB");
  expect(formatBytes(1023.97 * MB)).toBe("1\u00a0GB");
});

test("two different sizes never look equal, and share one unit", () => {
  const sizes = (...bytes: number[]) =>
    formatSizes(bytes).map((text) => text.replace("\u00a0", " "));

  expect(sizes(499.8 * KB, 500 * KB)).toEqual(["499.8 KB", "500 KB"]);
  expect(sizes(MB + 400, MB)).toEqual(["1024.4 KB", "1024 KB"]);
  expect(sizes(4.79 * MB, 4.82 * MB)).toEqual(["4905 KB", "4936 KB"]);
  expect(sizes(1023.97 * MB, 1024 * MB)).toEqual(["1048545 KB", "1048576 KB"]);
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
