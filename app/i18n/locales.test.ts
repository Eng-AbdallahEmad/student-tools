import { expect, test } from "vitest";

import { isLocale, localeFromPath } from "./locales";

test("only known locales are accepted", () => {
  expect(isLocale("ar")).toBe(true);
  expect(isLocale("en")).toBe(true);
  expect(isLocale("fr")).toBe(false);
  expect(isLocale("AR")).toBe(false);
  expect(isLocale(undefined)).toBe(false);
});

test("the locale comes from the first URL segment, Arabic by default", () => {
  expect(localeFromPath("/en")).toBe("en");
  expect(localeFromPath("/en/tools/image-compress")).toBe("en");
  expect(localeFromPath("/ar/")).toBe("ar");
  expect(localeFromPath("/")).toBe("ar");
  expect(localeFromPath("/english")).toBe("ar");
});
