import { expect, test } from "vitest";

import { nameRuns, shortenStem, splitExtension } from "./split-file-name";

test("the extension is separated from the name", () => {
  expect(splitExtension("report.final.pdf")).toEqual({
    stem: "report.final",
    extension: "pdf",
  });
  expect(splitExtension("واجب.JPG").extension).toBe("JPG");
});

test("a name without a real extension keeps its whole text", () => {
  for (const name of ["صورة", ".gitignore", "v2.final version", "a."]) {
    expect(splitExtension(name)).toEqual({ stem: name, extension: null });
  }
});

test("a short name is not changed", () => {
  expect(shortenStem("واجب_الإحصاء", 44)).toBe("واجب_الإحصاء");
});

test("a long name keeps whole words from its start and end", () => {
  const stem = "مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_الدكتور_final_v7";
  const short = shortenStem(stem, 44);
  const [start, end] = short.split("… ");

  expect(stem.startsWith(start)).toBe(true);
  expect(stem.endsWith(end)).toBe(true);
  expect(start.endsWith("_")).toBe(true);
  expect(end).toContain("final_v7");
  expect(short.length).toBeLessThanOrEqual(46);
});

test("one endless word is still shortened, without splitting an emoji", () => {
  expect(shortenStem("a".repeat(80), 20)).toBe(`${"a".repeat(19)}…`);
  expect(shortenStem("👩‍🎓".repeat(30), 10)).toBe(`${"👩‍🎓".repeat(9)}…`);
});

test("short Latin runs in a mixed name do not wrap", () => {
  expect(nameRuns("صورة IMG_2026")).toEqual([
    { text: "صورة ", keep: false },
    { text: "IMG_2026", keep: true },
  ]);
  expect(nameRuns("a".repeat(40))[0].keep).toBe(false);
});
