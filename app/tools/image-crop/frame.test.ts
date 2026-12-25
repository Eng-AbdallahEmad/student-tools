import { describe, expect, test } from "vitest";

import {
  cornerPoint,
  corners,
  firstView,
  isWholeImage,
  largestFrame,
  margin,
  moveCorner,
  moveFrame,
  placeView,
  directionOf,
  ratioNames,
  ratioOf,
  reveal,
  scaleOf,
  switchFrame,
  turnFrame,
  turnedSize,
  wholeFrame,
  zoomAt,
  type Frame,
  type RatioName,
  type Size,
} from "./frame";

const image: Size = { width: 4000, height: 3000 };
const start = (ratio: RatioName) => ratioOf({ ratio, switched: false });
const inside = (frame: Frame, { width, height }: Size) => {
  expect(frame.x).toBeGreaterThanOrEqual(-1e-6);
  expect(frame.y).toBeGreaterThanOrEqual(-1e-6);
  expect(frame.x + frame.width).toBeLessThanOrEqual(width + 1e-6);
  expect(frame.y + frame.height).toBeLessThanOrEqual(height + 1e-6);
};

test("each ratio starts as large as it can, in the middle", () => {
  expect(largestFrame(image, null)).toEqual({ x: 0, y: 0, ...image });
  expect(largestFrame(image, start("square"))).toEqual({
    x: 500,
    y: 0,
    width: 3000,
    height: 3000,
  });
  // A photo for papers stands upright, also in a photo that lies.
  const card = largestFrame(image, start("4x6"));
  expect([card.width, card.height]).toEqual([2000, 3000]);
});

test("a frame moves, but never out of the image", () => {
  const frame = { x: 100, y: 100, width: 1000, height: 500 };
  expect(moveFrame(frame, { x: 300, y: 50 }, image)).toMatchObject({
    x: 300,
    y: 50,
  });
  expect(moveFrame(frame, { x: -50, y: 9000 }, image)).toMatchObject({
    x: 0,
    y: 2500,
  });
});

describe("moving a corner", () => {
  const frame = { x: 1000, y: 1000, width: 1000, height: 1000 };
  const free = { image, ratio: null, smallest: 100 };

  test("changes both sides, and the opposite corner stays", () => {
    expect(moveCorner(frame, "tl", { x: 500, y: 800 }, free)).toEqual({
      x: 500,
      y: 800,
      width: 1500,
      height: 1200,
    });
    expect(moveCorner(frame, "br", { x: 2500, y: 2200 }, free)).toEqual({
      x: 1000,
      y: 1000,
      width: 1500,
      height: 1200,
    });
  });

  test("a corner pulled past the other one stops at the smallest size", () => {
    expect(moveCorner(frame, "br", { x: 0, y: 0 }, free)).toMatchObject({
      x: 1000,
      y: 1000,
      width: 100,
      height: 100,
    });
  });

  test.each(ratioNames)("%s stays inside, from every corner", (name) => {
    const ratio = start(name);
    for (const corner of corners) {
      for (const to of [
        { x: -500, y: -500 },
        { x: 9000, y: 9000 },
        { x: 1700, y: 100 },
        { x: 1500, y: 1500 },
      ]) {
        const next = moveCorner(largestFrame(image, ratio), corner, to, {
          image,
          ratio,
          smallest: 100,
        });
        inside(next, image);
        expect(Math.min(next.width, next.height)).toBeGreaterThanOrEqual(99.9);
        if (ratio) expect(next.width / next.height).toBeCloseTo(ratio, 6);
      }
    }
  });

  test("with a ratio, the opposite corner stays too", () => {
    const next = moveCorner(
      frame,
      "tl",
      { x: 1400, y: 1300 },
      { image, ratio: 1, smallest: 100 },
    );
    expect(cornerPoint(next, "br")).toEqual({ x: 2000, y: 2000 });
    expect(next.width).toBe(650);
  });
});

describe("switching between upright and wide", () => {
  test("only the shapes with a direction can switch", () => {
    const directions = ratioNames.map((ratio) => [
      directionOf({ ratio, switched: false }),
      directionOf({ ratio, switched: true }),
    ]);
    expect(
      Object.fromEntries(ratioNames.map((n, i) => [n, directions[i]])),
    ).toEqual({
      free: [null, null],
      square: [null, null],
      "4:3": ["wide", "upright"],
      "16:9": ["wide", "upright"],
      "4x6": ["upright", "wide"],
    });
    expect(ratioOf({ ratio: "4:3", switched: true })).toBeCloseTo(3 / 4);
    expect(ratioOf({ ratio: "4x6", switched: true })).toBeCloseTo(6 / 4);
  });

  test("the largest frame stays the largest, and twice changes nothing", () => {
    const wide = largestFrame(image, 16 / 9);
    const upright = switchFrame(wide, 9 / 16, image);
    expect(upright).toEqual(largestFrame(image, 9 / 16));
    const back = switchFrame(upright, 16 / 9, image);
    for (const side of ["x", "y", "width", "height"] as const) {
      expect(back[side]).toBeCloseTo(wide[side]);
    }
  });

  test("a smaller frame keeps its middle and its area", () => {
    const frame = { x: 1000, y: 1000, width: 800, height: 600 };
    const upright = switchFrame(frame, 3 / 4, image);
    expect(upright.x + upright.width / 2).toBeCloseTo(1400);
    expect(upright.y + upright.height / 2).toBeCloseTo(1300);
    expect(upright.width).toBeCloseTo(600);
    expect(upright.height).toBeCloseTo(800);
    // At the edge, it moves inside instead of getting smaller.
    const edge = switchFrame({ ...frame, y: 2400 }, 3 / 4, image);
    inside(edge, image);
    expect(edge.height).toBeCloseTo(800);
  });
});

describe("turning", () => {
  test("the frame stays around the same part", () => {
    const frame = { x: 100, y: 200, width: 1000, height: 500 };
    let now = frame;
    let size = image;
    for (let turn = 0; turn < 4; turn += 1) {
      now = turnFrame(now, size, null);
      size = turnedSize(size, 1);
      inside(now, size);
    }
    expect(now).toEqual(frame);
    expect(turnFrame(frame, image, null)).toEqual({
      x: 3000 - 200 - 500,
      y: 100,
      width: 500,
      height: 1000,
    });
  });

  test("a fixed ratio stays, and does not shrink with each turn", () => {
    const ratio = 16 / 9;
    let now = largestFrame(image, ratio);
    let size = image;
    for (let turn = 0; turn < 8; turn += 1) {
      now = turnFrame(now, size, ratio);
      size = turnedSize(size, 1);
      inside(now, size);
      expect(now.width / now.height).toBeCloseTo(ratio, 6);
    }
    expect(now.width).toBeGreaterThan(2900);
  });
});

test("the saved part has whole pixels, inside the image", () => {
  expect(
    wholeFrame({ x: 0.4, y: 2999.7, width: 4000.3, height: 0.2 }, image),
  ).toEqual({ x: 0, y: 2999, width: 4000, height: 1 });
  expect(isWholeImage(largestFrame(image, null), image)).toBe(true);
  expect(isWholeImage(largestFrame(image, 4 / 3), image)).toBe(true);
  expect(isWholeImage(largestFrame(image, 1), image)).toBe(false);
});

describe("the view", () => {
  const stage = { width: 348, height: 348 };
  const first = placeView({ zoom: 1, x: 0, y: 0 }, stage, image);

  test("shows the whole image, with room for the handles", () => {
    expect(first.x).toBe(margin);
    expect(scaleOf(first, stage, image)).toBeCloseTo(300 / 4000);
    expect(first.y).toBeCloseTo((348 - 225) / 2);
  });

  test("a zoom keeps the point under the fingers in place", () => {
    const at = { x: 200, y: 180 };
    const under = (view: typeof first) => {
      const scale = scaleOf(view, stage, image);
      return [(at.x - view.x) / scale, (at.y - view.y) / scale];
    };
    const near = zoomAt(first, 3, at, stage, image);
    expect(near.zoom).toBe(3);
    under(near).forEach((value, index) =>
      expect(value).toBeCloseTo(under(first)[index]),
    );
    expect(zoomAt(near, 0.1, at, stage, image)).toEqual(first);
    expect(zoomAt(near, 99, at, stage, image).zoom).toBe(12);
  });

  test("a corner that is out of sight comes into view", () => {
    const near = zoomAt(first, 4, { x: 0, y: 0 }, stage, image);
    const corner = { x: 4000, y: 3000 };
    const moved = reveal(near, corner, stage, image);
    const scale = scaleOf(moved, stage, image);
    expect(moved.x + corner.x * scale).toBeCloseTo(348 - margin);
    expect(moved.y + corner.y * scale).toBeCloseTo(348 - margin);
  });

  test("a frame from before is on the stage again", () => {
    const chat = { width: 300, height: 3000 };
    const low = { x: 0, y: 2700, width: 300, height: 200 };
    const { view, frame } = firstView(stage, chat, null, low);
    expect(frame).toEqual(low);
    const middle = view.y + 2800 * scaleOf(view, stage, chat);
    expect(middle).toBeGreaterThanOrEqual(margin);
    expect(middle).toBeLessThanOrEqual(stage.height - margin);
  });

  test("a long screenshot starts close, with a frame that can be seen", () => {
    const chat = { width: 1080, height: 8000 };
    const { view, frame } = firstView(stage, chat, null);
    const scale = scaleOf(view, stage, chat);
    expect(chat.width * scale).toBeGreaterThanOrEqual(119);
    expect(view.y + frame.height * scale).toBeLessThanOrEqual(348 - margin + 1);
    expect(frame).toMatchObject({ x: 0, y: 0, width: 1080 });
    expect(firstView(stage, image, null).frame).toEqual({
      x: 0,
      y: 0,
      ...image,
    });
  });
});
