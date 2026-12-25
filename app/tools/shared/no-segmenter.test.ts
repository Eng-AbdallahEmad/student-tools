import { afterEach, beforeEach, expect, test, vi } from "vitest";

// Firefox got Intl.Segmenter in version 125. The shared code must load without
// it, because an error while loading leaves a page that looks alive but is not.

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
});
afterEach(() => vi.unstubAllGlobals());

test("names are shortened without Intl.Segmenter", async () => {
  const { shortenStem } = await import("../../components/split-file-name");
  expect(shortenStem(`Start${"x".repeat(70)}Final7`, 20)).toHaveLength(20);
});

test("names in a ZIP are made without Intl.Segmenter", async () => {
  const { zipNames } = await import("./zip");
  expect(zipNames(["صورة.jpg", "صورة.jpg"])).toEqual([
    "صورة.jpg",
    "صورة (2).jpg",
  ]);
});
