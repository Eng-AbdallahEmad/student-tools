import { expect, test } from "vitest";

import { homePath, switchLocalePath, toolPath } from "./paths";

test("paths start with the locale", () => {
  expect(homePath("ar")).toBe("/ar");
  expect(toolPath("en", "image-crop")).toBe("/en/tools/image-crop");
});

test("switching the language keeps the page", () => {
  expect(switchLocalePath("/ar", "en")).toBe("/en");
  expect(switchLocalePath("/en/tools/image-crop", "ar")).toBe(
    "/ar/tools/image-crop",
  );
});

test("a trailing slash does not change the link", () => {
  expect(switchLocalePath("/ar/", "en")).toBe("/en");
  expect(switchLocalePath("/ar/tools/image-crop/", "en")).toBe(
    "/en/tools/image-crop",
  );
});

test("a page without a locale switches to the home page", () => {
  expect(switchLocalePath("/", "en")).toBe("/en");
  expect(switchLocalePath("/404", "ar")).toBe("/ar");
});
