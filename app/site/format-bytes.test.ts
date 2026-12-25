import { expect, test } from "vitest";

import { formatBytes } from "./format-bytes";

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

test("two different sizes never look the same side by side", () => {
  expect(formatBytes(499.8 * KB, [500 * KB])).toBe("499.8\u00a0KB");
  expect(formatBytes(500.4 * KB, [500 * KB])).toBe("500.4\u00a0KB");
  expect(formatBytes(50.03 * MB, [50 * MB])).toBe("50.03\u00a0MB");
  expect(formatBytes(4.79 * MB, [5 * MB, 4.82 * MB])).toBe("4.79\u00a0MB");
  expect(formatBytes(463 * KB, [500 * KB])).toBe("463\u00a0KB");
});

test("a tiny file is never 0 KB", () => {
  expect(formatBytes(12)).toBe("1\u00a0KB");
});
