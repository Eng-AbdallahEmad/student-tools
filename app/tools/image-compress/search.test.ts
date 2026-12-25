import { describe, expect, test } from "vitest";

import {
  lessClarity,
  maxTries,
  normalClarity,
  searchUnderTarget,
  type Clarity,
} from "./search";

/** Behaves like a JPG encoder: more pixels or quality means more bytes. */
function search(options: {
  width: number;
  height: number;
  target: number;
  clarity?: Clarity;
  lossless?: boolean;
  /** Bytes for each pixel at full quality. */
  detail?: number;
}) {
  const tries: { width: number; height: number; quality: number }[] = [];
  const { width, height, target, lossless = false, detail = 0.5 } = options;
  const run = searchUnderTarget({
    width,
    height,
    targetBytes: target,
    clarity: options.clarity ?? normalClarity,
    lossless,
    encode: (w, h, quality) => {
      tries.push({ width: w, height: h, quality });
      const bytes = Math.round(
        w * h * detail * (lossless ? 1 : quality ** 2.5),
      );
      return Promise.resolve({ width: w, height: h, quality, bytes });
    },
  });
  return run.then((result) => ({ result, tries }));
}

const photo = { width: 4000, height: 3000 };

test("a result is under the target and uses most of it", async () => {
  for (const target of [200_000, 300_000, 500_000, 1_000_000, 2_000_000]) {
    const { result, tries } = await search({
      ...photo,
      target,
      detail: 0.2,
    });
    expect(result.bytes).toBeLessThan(target);
    expect(result.bytes).toBeGreaterThan(target * 0.85);
    expect(tries.length).toBeLessThanOrEqual(maxTries);
  }
});

test("exactly the target is not under the target", async () => {
  const { result } = await search({
    width: 100,
    height: 100,
    target: 5000,
    lossless: true,
  });
  expect(result.bytes).toBe(5000);
  const under = await search({
    width: 100,
    height: 100,
    target: 5001,
    lossless: true,
  });
  expect(under.tries).toHaveLength(1);
});

test("quality goes down first, but not below the first quality", async () => {
  const roomy = await search({ ...photo, target: 3_500_000 });
  expect(roomy.result.width).toBe(4000);
  expect(roomy.result.quality).toBeGreaterThan(normalClarity.firstQuality);

  const tight = await search({ ...photo, target: 1_000_000 });
  expect(tight.result.width).toBeLessThan(4000);
  expect(tight.result.quality).toBe(normalClarity.firstQuality);
});

test("quality goes below that only at the smallest dimensions", async () => {
  const { result } = await search({ ...photo, target: 350_000 });
  expect(result).toMatchObject({ width: 1600, height: 1200 });
  expect(result.quality).toBeLessThan(normalClarity.firstQuality);
  expect(result.quality).toBeGreaterThanOrEqual(normalClarity.lowestQuality);
});

describe("dimensions that stay readable", () => {
  const chat = { width: 1080, height: 8000 };

  test("a long chat screenshot keeps its width", async () => {
    const { result, tries } = await search({ ...chat, target: 200_000 });
    expect(result.bytes).toBeGreaterThan(200_000);
    for (const { width } of tries) expect(width).toBe(1080);
  });

  test("less clarity goes to a short side of 750, never less", async () => {
    const { result, tries } = await search({
      ...chat,
      target: 200_000,
      clarity: lessClarity,
    });
    expect(result.width).toBe(750);
    expect(result.height).toBe(5556);
    for (const { width } of tries) expect(width).toBeGreaterThanOrEqual(750);
  });

  test.each([
    [600, 400],
    [1200, 1200],
    [400, 9000],
  ])("%i×%i is never enlarged or reduced", async (width, height) => {
    for (const clarity of [normalClarity, lessClarity]) {
      if (Math.min(width, height) > clarity.smallestShortSide) continue;
      const { tries } = await search({ width, height, target: 1000, clarity });
      for (const attempt of tries) {
        expect(attempt).toMatchObject({ width, height });
      }
    }
  });
});

test("a missed target gives the smallest version that was allowed", async () => {
  const { result } = await search({ ...photo, target: 50_000 });
  expect(result).toMatchObject({
    width: 1600,
    height: 1200,
    quality: normalClarity.lowestQuality,
  });
});

test("a PNG changes only its dimensions", async () => {
  const { result, tries } = await search({
    ...photo,
    target: 5_000_000,
    detail: 2,
    lossless: true,
  });
  expect(result.bytes).toBeLessThan(5_000_000);
  expect(result.width).toBeLessThan(4000);
  expect(tries.length).toBeLessThanOrEqual(maxTries);
});

test("a PNG that grows when it is reduced keeps its dimensions", async () => {
  // Reduced flat colors get soft edges, and those are hard to pack.
  const { result } = await searchUnderTarget({
    width: 3000,
    height: 2000,
    targetBytes: 500_000,
    clarity: normalClarity,
    lossless: true,
    encode: (width, height) =>
      Promise.resolve({
        width,
        height,
        bytes: width === 3000 ? 620_000 : 700_000,
      }),
  }).then((version) => ({ result: version }));
  expect(result).toEqual({ width: 3000, height: 2000, bytes: 620_000 });
});
