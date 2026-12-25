import { expect, test } from "vitest";

import { makeZip, zipNames } from "./zip";

test("equal names get a number, in the same order", () => {
  expect(
    zipNames(["صورة.jpg", "a.jpg", "صورة.jpg", "A.JPG", "صورة.jpg"]),
  ).toEqual(["صورة.jpg", "a.jpg", "صورة (2).jpg", "A (2).JPG", "صورة (3).jpg"]);
});

test("a number never takes a name that is already used", () => {
  expect(zipNames(["a (2).jpg", "a.jpg", "a.jpg"])).toEqual([
    "a (2).jpg",
    "a.jpg",
    "a (3).jpg",
  ]);
  expect(zipNames(["a.jpg", "a.jpg", "a (2).jpg"])).toEqual([
    "a.jpg",
    "a (2).jpg",
    "a (2) (2).jpg",
  ]);
});

test("the same Arabic letters written in two ways are one name", () => {
  const composed = "\u0623حمد.jpg";
  const separate = "\u0627\u0654حمد.jpg";
  expect(zipNames([composed, separate])).toEqual([composed, "أحمد (2).jpg"]);
});

test("a name cannot leave the folder, or be refused by Windows", () => {
  expect(
    zipNames([
      "../../x.jpg",
      'a:b?"c".png',
      "line\nbreak.jpg",
      " . ",
      ".x.jpg",
    ]),
  ).toEqual(["_.._x.jpg", "a_b__c_.png", "line_break.jpg", "image", "x.jpg"]);
});

test("a very long Arabic name fits, and keeps its end", () => {
  const long = `${"تقرير_".repeat(30)}قياس_الجهد-compressed.jpg`;
  const [first, second] = zipNames([long, long]);
  for (const name of [first, second]) {
    expect(new TextEncoder().encode(name).length).toBeLessThanOrEqual(240);
  }
  expect(first.endsWith("قياس_الجهد-compressed.jpg")).toBe(true);
  expect(second.endsWith("قياس_الجهد-compressed (2).jpg")).toBe(true);
});

test("the ZIP fails when one file cannot be read any more", async () => {
  const gone = new Blob(["x"]);
  gone.stream = () =>
    new ReadableStream({ start: (stream) => stream.error(new Error("gone")) });
  await expect(makeZip([{ name: "a.jpg", blob: gone }])).rejects.toThrow();
});
