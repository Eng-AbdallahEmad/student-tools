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

test("a tiny file is never 0 KB", () => {
  expect(formatBytes(12)).toBe("1\u00a0KB");
});
