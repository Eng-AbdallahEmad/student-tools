import { expect, test } from "vitest";

import type { FileCheck } from "./image-info";
import { maxInputBytes, maxPixels, overLimit } from "./limits";
import { tools } from "../registry";

const image = (width: number, height: number): FileCheck => ({
  ok: true,
  info: { type: "jpg", width, height, mayBeTransparent: false },
});

test("an image tool cannot go live before the limits are set", () => {
  const live = tools.filter(({ status }) => status === "live");
  if (live.some(({ category }) => category === "image")) {
    expect(maxInputBytes).toBeGreaterThan(0);
    expect(maxPixels).toBeGreaterThan(0);
  }
});

test("an image is refused only when it is over a limit", () => {
  expect(overLimit(25_000_000, image(6000, 4000))).toBeNull();
  // A 24 MP photo from an iPhone.
  expect(overLimit(1000, image(5712, 4284))).toBeNull();
  expect(overLimit(25_000_001, image(100, 100))).toEqual({
    by: "bytes",
    limit: 25_000_000,
  });
  expect(overLimit(1000, image(6126, 4000))).toEqual({
    by: "pixels",
    limit: 24_500_000,
    width: 6126,
    height: 4000,
  });
  // A file that cannot be read has its own message.
  expect(overLimit(1000, { ok: false, problem: "damaged" })).toBeNull();
});
