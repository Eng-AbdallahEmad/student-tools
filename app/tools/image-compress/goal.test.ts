import { describe, expect, test } from "vitest";

import { firstAnswer, goalOf, parseKilobytes, targetSizes } from "./goal";

test("targets use the smaller meaning of KB and MB", () => {
  expect(targetSizes).toEqual([200_000, 500_000, 1_000_000]);
});

describe("a typed size", () => {
  test.each([
    ["300", 300],
    ["٣٠٠", 300],
    ["۳۰۰", 300],
    [" 1,500 ", 1500],
    ["١٬٥٠٠", 1500],
    ["10", 10],
    ["50000", 50_000],
  ])("%s is read", (text, value) => {
    expect(parseKilobytes(text)).toBe(value);
  });

  test.each(["", "abc", "9", "50001", "-300", "1.5", "300 KB", "٣٫٥", "1e3"])(
    "%j is refused",
    (text) => {
      expect(parseKilobytes(text)).toBeNull();
    },
  );
});

test("the answer becomes a goal, or null while the number is missing", () => {
  expect(goalOf(firstAnswer)).toEqual({ by: "size", bytes: 500_000 });

  const other = { ...firstAnswer, choice: "other" as const };
  expect(goalOf(other)).toBeNull();
  expect(goalOf({ ...other, kilobytes: "٣٠٠" })).toEqual({
    by: "size",
    bytes: 300_000,
  });
  expect(goalOf({ ...other, otherBy: "quality" })).toEqual({
    by: "quality",
    percent: 80,
  });
});
