import { describe, expect, test } from "vitest";

import { locales } from "../../i18n/locales";
import { resultBubbles } from "../shared/quantity";
import { compressText } from "./text";

const KB = 1000;
const MB = 1000 * KB;

describe.each(locales)("%s captions tell the true share", (locale) => {
  const t = compressText[locale];

  test("less than 1% is not called one bubble of a hundred", () => {
    const share = resultBubbles({
      original: 24.6 * MB,
      result: 96 * KB,
      target: 100 * KB,
    });
    expect(share).toMatchObject({ left: 1, underOne: true });
    expect(t.left(share)).toMatch(/أقل من|Less than/);
    expect(t.left(share)).not.toContain("100");
    expect(t.left(share)).not.toContain("99%");
  });

  test("a missed target under 1% says so too", () => {
    const share = resultBubbles({
      original: 48 * MB,
      result: 230 * KB,
      target: 200 * KB,
    });
    expect(t.missedWhy(share)).toMatch(/أقل من|Less than/);
    expect(t.missedWhy(share)).toContain("1%");
  });

  test("a tiny saving is not called 0%", () => {
    const share = resultBubbles({
      original: 1000 * KB,
      result: 998 * KB,
      target: 1 * MB,
    });
    expect(t.left(share)).not.toMatch(/(^|\D)0%/);
    expect(t.left(share)).toContain("1%");
  });

  test("exactly 1% is one honest bubble", () => {
    const share = resultBubbles({
      original: 100 * MB,
      result: 1 * MB,
      target: 2 * MB,
    });
    expect(share.underOne).toBe(false);
    expect(t.left(share)).toContain("99%");
  });
});
