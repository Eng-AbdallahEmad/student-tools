import { expect, test } from "vitest";

import { parseRanges, writeRanges } from "./ranges";

test.each([
  ["1-3, 7", [1, 2, 3, 7]],
  ["٧، ١-٣", [7, 1, 2, 3]],
  ["۱–۳؛ ۷", [1, 2, 3, 7]],
  [" 2 ", [2]],
  ["1 - 3", [1, 2, 3]],
  ["1 3 5", [1, 3, 5]],
  ["8-", [8, 9, 10]],
  ["5-3", [5, 4, 3]],
  ["1-3, 2-4, 1", [1, 2, 3, 4]],
  ["1,,2,", [1, 2]],
  ["\u20661-3, 7\u2069", [1, 2, 3, 7]],
])("%j", (text, pages) => {
  expect(parseRanges(text, 10)).toEqual({ ok: true, pages });
});

test.each([
  ["", "", "empty"],
  [" , ", "", "empty"],
  ["1-3, x", "x", "unclear"],
  ["1-2-3", "1-2-3", "unclear"],
  ["-3", "-3", "unclear"],
  ["1.5", "1.5", "unclear"],
  ["0", "0", "outside"],
  ["9-11", "9-11", "outside"],
  ["2, 999999", "999999", "outside"],
] as const)(
  "%j is refused, and the page can say which part",
  (text, part, reason) => {
    expect(parseRanges(text, 10)).toEqual({ ok: false, part, reason });
  },
);

test("pages are written as short as possible", () => {
  expect(writeRanges([1, 2, 3, 7])).toBe("1-3, 7");
  expect(writeRanges([3, 2, 1])).toBe("3, 2, 1");
  expect(writeRanges([])).toBe("");
});
