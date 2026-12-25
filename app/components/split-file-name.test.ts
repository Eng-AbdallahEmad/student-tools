import { expect, test } from "vitest";

import {
  nameRuns,
  shortenStem,
  splitExtension,
  splitForLine,
} from "./split-file-name";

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
  const long = `Start${"x".repeat(70)}Final7`;
  const short = shortenStem(long, 20);
  expect(short).toHaveLength(20);
  expect(short).toMatch(/^Start.*….*Final7$/);
  expect(shortenStem("👩‍🎓".repeat(30), 10)).toBe(
    `${"👩‍🎓".repeat(6)}…${"👩‍🎓".repeat(3)}`,
  );
});

test.each([
  ["واجب_1", "واجب_1", ""],
  ["واجب_الإحصاء_صفحة_1_نهائي", "واجب_الإحصاء_", "صفحة_1_نهائي"],
  ["Final Project - scan_600dpi", "Final Project - ", "scan_600dpi"],
  ["WhatsAppImage20261214093512", "WhatsAppImage202612", "14093512"],
])("%s keeps its end on one line", (stem, start, end) => {
  expect(splitForLine(stem)).toEqual({ start, end });
});

test("a cut inside an Arabic word keeps its letters connected", () => {
  const { start, end } = splitForLine("المستنداتالجامعيةالنهائية");
  expect(start.endsWith("\u200d")).toBe(true);
  expect(end.startsWith("\u200d")).toBe(true);
  expect((start + end).replaceAll("\u200d", "")).toBe(
    "المستنداتالجامعيةالنهائية",
  );
});

test("short Latin runs in a mixed name do not wrap", () => {
  expect(nameRuns("صورة IMG_2026")).toEqual([
    { text: "صورة ", keep: false, ltr: false },
    { text: "IMG_2026", keep: true, ltr: false },
  ]);
  expect(nameRuns("a".repeat(40))[0].keep).toBe(false);
});

test("a date keeps its own direction, without the separator after it", () => {
  expect(nameRuns("واجب 14-12-2026_نهائي")).toEqual([
    { text: "واجب ", keep: false, ltr: false },
    { text: "14-12-2026", keep: true, ltr: true },
    { text: "_نهائي", keep: false, ltr: false },
  ]);
});

test.each([
  ["واجب_14_12_2026", "14_12_2026"],
  ["واجب 2026-12-14_10-30", "2026-12-14_10-30"],
  ["واجب_14_12_2026_نهائي", "14_12_2026"],
  ["محاضرة 2026-12-14_10-30 الجزء الثاني", "2026-12-14_10-30"],
])("the date in %s keeps its own direction", (name, date) => {
  expect(nameRuns(name).filter(({ ltr }) => ltr)).toEqual([
    { text: date, keep: true, ltr: true },
  ]);
});
