import { expect, test } from "vitest";

import { excessBubbles, resultBubbles, targetBubbles } from "./quantity";

const KB = 1000;
const MB = 1000 * KB;

test("a result under the target has no bubbles over it", () => {
  expect(
    resultBubbles({ original: 4.8 * MB, result: 463 * KB, target: 500 * KB }),
  ).toEqual({ left: 10, over: 0, smallerBy: 90, underOne: false });
});

test("a missed target shows how much is over it", () => {
  expect(
    resultBubbles({ original: 6.2 * MB, result: 312 * KB, target: 200 * KB }),
  ).toEqual({ left: 5, over: 2, smallerBy: 95, underOne: false });
});

test("a missed target always shows at least one bubble over it", () => {
  const { left, over } = resultBubbles({
    original: 48 * MB,
    result: 230 * KB,
    target: 200 * KB,
  });
  expect(left).toBe(1);
  expect(over).toBe(1);
});

test("the target is rounded down, and never above one hundred", () => {
  expect(targetBubbles(500 * KB, 4.8 * MB)).toBe(10);
  expect(targetBubbles(200 * KB, 48 * MB)).toBe(0);
  expect(targetBubbles(2 * MB, 1 * MB)).toBe(100);
});

test("bubbles above the limit stay between one and three rows", () => {
  expect(excessBubbles(68.4 * MB, 50 * MB)).toBe(37);
  expect(excessBubbles(50.01 * MB, 50 * MB)).toBe(1);
  expect(excessBubbles(1400 * MB, 50 * MB)).toBe(60);
});

test("an empty file never produces NaN", () => {
  const share = resultBubbles({ original: 0, result: 0, target: 500 * KB });
  expect(Object.values(share)).not.toContain(NaN);
});
