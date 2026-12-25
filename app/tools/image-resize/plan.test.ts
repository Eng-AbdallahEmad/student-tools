import { describe, expect, test } from "vitest";

import { maxResultPixels } from "../shared/limits";
import {
  firstAnswer,
  goalOf,
  missingField,
  planSize,
  shownFields,
  turnLock,
  type,
} from "./plan";

const photo = { width: 4000, height: 3000 };

describe("the answer", () => {
  test("one typed side is enough while the ratio is locked", () => {
    const answer = type(firstAnswer, "width", "١٢٠٠");
    expect(goalOf(answer)).toEqual({ by: "pixels", width: 1200 });
    expect(shownFields(answer, photo)).toEqual({
      width: "١٢٠٠",
      height: "900",
    });
    // Several images have different ratios, so nothing can be calculated.
    expect(shownFields(answer, null).height).toBe("");

    const turned = type(answer, "height", "600");
    expect(goalOf(turned)).toEqual({ by: "pixels", height: 600 });
    expect(shownFields(turned, photo).width).toBe("800");
  });

  test("without the lock, both sides are needed", () => {
    const open = turnLock(type(firstAnswer, "width", "1200"), photo);
    expect(open).toMatchObject({ width: "1200", height: "900", locked: false });
    const square = type(open, "height", "1200");
    expect(goalOf(square)).toEqual({ by: "pixels", width: 1200, height: 1200 });
    expect(goalOf(type(square, "height", ""))).toBeNull();
    expect(missingField(type(square, "height", ""))).toBe("height");
    expect(goalOf(turnLock(square, photo))).toEqual({
      by: "pixels",
      width: 1200,
    });
  });

  test("the lock never changes the ratio, whatever a phone can save", () => {
    const huge = type(firstAnswer, "width", "10000");
    expect(shownFields(huge, photo).height).toBe("7500");
    const open = turnLock(huge, photo);
    const goal = goalOf(open)!;
    expect(goal).toEqual({ by: "pixels", width: 10_000, height: 7500 });
    const plan = planSize(goal, photo);
    expect(plan).toMatchObject({ stretched: false, capped: true });
    expect(plan.width / plan.height).toBeCloseTo(4 / 3, 2);

    // A follower that is more than a field may have.
    const chat = { width: 1080, height: 8000 };
    const long = turnLock(type(firstAnswer, "width", "5000"), chat);
    expect(long).toMatchObject({ width: "1350", height: "10000" });
    expect(planSize(goalOf(long)!, chat).stretched).toBe(false);
  });

  test.each(["", "0", "12.5", "-5", "10001", "abc"])(
    "%j is no usable size",
    (text) => {
      expect(goalOf(type(firstAnswer, "width", text))).toBeNull();
    },
  );

  test("a percent is ready or typed", () => {
    expect(goalOf({ ...firstAnswer, choice: 50 })).toEqual({
      by: "percent",
      percent: 50,
    });
    const typed = { ...firstAnswer, choice: "percent" as const };
    expect(goalOf(typed)).toBeNull();
    expect(missingField(typed)).toBe("percent");
    expect(goalOf({ ...typed, percent: "150" })).toEqual({
      by: "percent",
      percent: 150,
    });
    expect(goalOf({ ...typed, percent: "401" })).toBeNull();
  });
});

describe("the new dimensions", () => {
  test("follow the ratio of each image", () => {
    const goal = { by: "pixels", width: 1000 } as const;
    expect(planSize(goal, photo)).toEqual({
      width: 1000,
      height: 750,
      enlarged: false,
      stretched: false,
      capped: false,
    });
    expect(planSize(goal, { width: 1080, height: 8000 }).height).toBe(7407);
    expect(planSize({ by: "percent", percent: 25 }, photo)).toMatchObject({
      width: 1000,
      height: 750,
    });
  });

  test("are never zero", () => {
    expect(
      planSize({ by: "percent", percent: 1 }, { width: 40, height: 9000 }),
    ).toMatchObject({ width: 1, height: 90 });
  });

  test("say when the image gets larger, on any side", () => {
    expect(planSize({ by: "percent", percent: 100 }, photo).enlarged).toBe(
      false,
    );
    expect(planSize({ by: "percent", percent: 101 }, photo).enlarged).toBe(
      true,
    );
    expect(
      planSize({ by: "pixels", width: 100, height: 3001 }, photo).enlarged,
    ).toBe(true);
  });

  test("say when the image gets stretched", () => {
    const both = (width: number, height: number) =>
      planSize({ by: "pixels", width, height }, photo).stretched;
    expect(both(1200, 1200)).toBe(true);
    expect(both(1200, 900)).toBe(false);
    expect(both(1201, 900)).toBe(false);
  });

  test("stay within what every phone can save", () => {
    const plan = planSize({ by: "pixels", width: 10_000 }, photo);
    expect(plan.capped).toBe(true);
    expect(plan.width * plan.height).toBeLessThanOrEqual(maxResultPixels);
    expect(plan.width / plan.height).toBeCloseTo(4 / 3, 2);

    // Few pixels, but one side would be 450,000 long.
    const strip = { width: 60, height: 9000 };
    const long = planSize({ by: "pixels", width: 3000 }, strip);
    expect(long).toMatchObject({ width: 109, height: 16_384, capped: true });
    const screenshot = { width: 800, height: 20_000 };
    expect(planSize({ by: "pixels", width: 799 }, screenshot)).toMatchObject({
      width: 799,
      height: 19_975,
      capped: false,
    });
  });

  test("a large photo that keeps its dimensions but changes its type is drawn", () => {
    const large = { width: 5712, height: 4284 };
    for (const goal of [
      { by: "percent", percent: 100 },
      { by: "pixels", width: 5712 },
    ] as const) {
      const plan = planSize(goal, large, true);
      expect(plan.capped).toBe(true);
      expect(plan.width * plan.height).toBeLessThanOrEqual(maxResultPixels);
    }
    expect(planSize({ by: "percent", percent: 100 }, photo, true)).toEqual(
      planSize({ by: "percent", percent: 100 }, photo),
    );
  });

  test("a large photo that keeps its dimensions is not touched", () => {
    const large = { width: 5712, height: 4284 };
    expect(planSize({ by: "percent", percent: 100 }, large)).toEqual({
      ...large,
      enlarged: false,
      stretched: false,
      capped: false,
    });
  });
});
