import { expect, test } from "vitest";

import {
  canTryAgain,
  foundIn,
  itemFrom,
  pdfName,
  placesByName,
} from "./images";

const item = (name: string) => itemFrom(new File(["x"], name), 1);

test("names are ordered as people count", () => {
  const names = ["صفحة 10.jpg", "صفحة 2.jpg", "صفحة 1.jpg"];
  expect(placesByName(names.map(item))).toEqual([2, 1, 0]);
  expect(placesByName(["b.jpg", "a.jpg", "a.jpg"].map(item))).toEqual([
    1, 2, 0,
  ]);
});

test("the PDF has the name of the first image", () => {
  expect(pdfName("واجب_1.jpg")).toBe("واجب_1.pdf");
  expect(pdfName("IMG_2.HEIC")).toBe("IMG_2.pdf");
  expect(pdfName("scan")).toBe("scan.pdf");
});

test("only a problem that may pass can be tried again", () => {
  const photo = item("a.jpg");
  const unreadable = foundIn(photo, { ok: false, problem: "unreadable" });
  expect(canTryAgain({ ...photo, ...unreadable })).toBe(true);
  const damaged = foundIn(photo, { ok: false, problem: "damaged" });
  expect(canTryAgain({ ...photo, ...damaged })).toBe(false);
  const fine = foundIn(photo, {
    ok: true,
    info: { type: "jpg", width: 1, height: 1, mayBeTransparent: false },
  });
  expect(fine.problem).toBeUndefined();
  expect(fine.info?.type).toBe("jpg");
});
