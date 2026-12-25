import { describe, expect, test } from "vitest";

import { pdfLimits } from "../shared/pdf-limits";
import { bytesFor, goalFor, layoutOf, turned } from "./plan";

const photo = { width: 3000, height: 4000 };
const wide = { width: 4000, height: 3000 };
const round = (value: number) => Math.round(value);

describe("the page of an image", () => {
  test("A4 stands or lies like the image", () => {
    expect(layoutOf(photo, "a4").page).toEqual({
      width: 595.28,
      height: 841.89,
    });
    expect(layoutOf(wide, "a4").page).toEqual({
      width: 841.89,
      height: 595.28,
    });
  });

  test.each(["a4", "a4-margins"] as const)(
    "%s: the image keeps its shape, in the middle, inside the page",
    (choice) => {
      const free = choice === "a4" ? 0 : 28;
      for (const size of [photo, wide, { width: 500, height: 5000 }]) {
        const { page, image } = layoutOf(size, choice);
        expect(image.width / image.height).toBeCloseTo(
          size.width / size.height,
        );
        expect(image.x).toBeGreaterThanOrEqual(free);
        expect(image.y).toBeGreaterThanOrEqual(free);
        expect(image.x * 2 + image.width).toBeCloseTo(page.width);
        expect(image.y * 2 + image.height).toBeCloseTo(page.height);
        // It touches the space for it on two sides.
        expect(Math.min(round(image.x), round(image.y))).toBe(free);
      }
    },
  );

  test("a page like the image has no space around it", () => {
    const { page, image } = layoutOf(wide, "image");
    expect(page.width / page.height).toBeCloseTo(4 / 3);
    expect(image).toEqual({ x: 0, y: 0, ...page });
    // It still fits on paper.
    expect(page.width).toBeLessThanOrEqual(841.89);
  });

  test("a quarter turn changes the sides", () => {
    expect(turned(photo, 0)).toEqual(photo);
    expect(turned(photo, 1)).toEqual(wide);
    expect(turned(photo, 6)).toEqual(photo);
    expect(turned(photo, 7)).toEqual(wide);
  });
});

describe("the size of an image", () => {
  const info = { type: "jpg", ...photo, mayBeTransparent: false } as const;

  test("a small JPG does not grow", () => {
    const goal = goalFor({ bytes: 90_000 }, info, "clear", 3);
    expect(goal).toEqual({ by: "size", bytes: 90_000 });
  });

  test("other types may need more bytes as a JPG", () => {
    const png = { ...info, type: "png" } as const;
    expect(goalFor({ bytes: 9000 }, png, "small", 3)).toEqual({
      by: "size",
      bytes: 250_000,
    });
  });

  test("many images stay under the limit together", () => {
    for (const count of [1, 49, 51, pdfLimits.images]) {
      expect(bytesFor("clear", count) * count).toBeLessThanOrEqual(
        pdfLimits.bytes,
      );
    }
    expect(bytesFor("clear", 10)).toBe(1_000_000);
    expect(bytesFor("small", pdfLimits.images)).toBe(250_000);
  });
});

test("a smaller file aims lower than the clear one, for every image", () => {
  const info = { type: "jpg", ...photo, mayBeTransparent: false } as const;
  for (const bytes of [30_000, 180_000, 250_000, 400_000, 5_000_000]) {
    const goal = (quality: "clear" | "small") => {
      const wanted = goalFor({ bytes }, info, quality, 3);
      return wanted.by === "size" ? wanted.bytes : NaN;
    };
    expect(goal("small")).toBeLessThanOrEqual(goal("clear") / 2);
  }
});
