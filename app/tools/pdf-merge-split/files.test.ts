import { describe, expect, test } from "vitest";

import type { PdfInfo } from "./document";
import {
  bytesIn,
  contentsOf,
  fileFrom,
  lossesIn,
  newName,
  overLimit,
  wholeFiles,
  type FileList,
  type PdfFile,
} from "./files";
import { remove } from "../shared/order";
import { pdfLimits } from "../shared/pdf-limits";
import {
  addItems,
  dropRefused,
  emptyList,
  isChecking,
  learn,
  undoItem,
} from "../shared/usable-list";

const info = (pages: number, loses: Partial<PdfInfo["loses"]> = {}) => ({
  pages: Array.from({ length: pages }, () => ({ width: 595, height: 842 })),
  loses: {
    form: false,
    answers: false,
    bookmarks: false,
    signature: false,
    ...loses,
  },
});
const pdf = (id: number, pages = 1, more: Partial<PdfFile> = {}): PdfFile => ({
  ...fileFrom(new File(["x"], `${id}.pdf`), id),
  info: info(pages),
  ...more,
});
const ids = ({ list, refused }: FileList) => [
  list.items.map(({ id }) => id),
  refused.map(({ id }) => id),
];

describe("the list of files", () => {
  const three = addItems(emptyList<PdfFile>(), [
    pdf(1, 1, { info: undefined }),
    pdf(2, 1, { info: undefined }),
    pdf(3, 1, { info: undefined }),
  ]);

  test("a file with a problem leaves the list, the others stay", () => {
    expect(isChecking(three.list.items)).toBe(true);
    const one = learn(three, 2, { problem: "password" });
    expect(ids(one)).toEqual([[1, 3], [2]]);
    const all = learn(learn(one, 1, { info: info(4) }), 3, { info: info(2) });
    expect(isChecking(all.list.items)).toBe(false);
  });

  test("a file that was removed while it was checked is not lost", () => {
    const removed = (id: number) => ({
      ...three,
      list: remove(three.list, (file) => file.id === id),
    });
    const good = undoItem(learn(removed(2), 2, { info: info(4) }));
    expect(ids(good)).toEqual([[1, 2, 3], []]);
    expect(good.list.items[1].info?.pages).toHaveLength(4);
    const bad = undoItem(learn(removed(2), 2, { problem: "damaged" }));
    expect(ids(bad)).toEqual([[1, 3], [2]]);
  });

  test("a refused file can go away or be tried again", () => {
    const refused = learn(three, 1, { problem: "load" });
    expect(ids(dropRefused(refused, 1))).toEqual([[2, 3], []]);
    const again = dropRefused(refused, 1, true);
    expect(ids(again)).toEqual([[2, 3, 1], []]);
    expect(isChecking(again.list.items)).toBe(true);
  });

  test("one file over the limit is refused before it is read", () => {
    const large = new File([], "a.pdf");
    Object.defineProperty(large, "size", { value: pdfLimits.bytes + 1 });
    expect(ids(addItems(emptyList<PdfFile>(), [fileFrom(large, 1)]))).toEqual([
      [],
      [1],
    ]);
  });
});

test("the limits count for all files together", () => {
  const large = (id: number, bytes: number) =>
    pdf(id, 1, { shown: { name: "a.pdf", bytes } });
  const half = pdfLimits.bytes / 2;
  expect(overLimit([large(1, half), large(2, half)])).toBeNull();
  expect(overLimit([large(1, half), large(2, half + 1)])).toBe("bytes");
  expect(overLimit([pdf(1, pdfLimits.pages - 1), pdf(2)])).toBeNull();
  expect(overLimit([pdf(1, pdfLimits.pages), pdf(2)])).toBe("pages");
  expect(bytesIn([large(1, 3), large(2, 4)])).toBe(7);
});

test("the losses name the places of the files", () => {
  expect(
    lossesIn([
      pdf(1, 1, { info: info(1, { bookmarks: true }) }),
      pdf(2),
      pdf(3, 1, { info: info(1, { bookmarks: true, signature: true }) }),
    ]),
  ).toEqual({ signature: [3], form: [], answers: [], bookmarks: [1, 3] });
});

test("the contents say where each file went", () => {
  const files = [pdf(7, 2), pdf(8, 3)];
  const picks = wholeFiles(files);
  expect(picks).toHaveLength(5);
  expect(contentsOf(files, picks)).toEqual([
    { id: 7, name: "7.pdf", pages: [1, 2] },
    { id: 8, name: "8.pdf", pages: [3, 4, 5] },
  ]);
  const some = [picks[4], picks[0], picks[2]];
  expect(contentsOf(files, some)).toEqual([
    { id: 8, name: "8.pdf", pages: [1, 3] },
    { id: 7, name: "7.pdf", pages: [2] },
  ]);
});

test("the new name says what is different, in the language of the name", () => {
  expect(newName("محاضرة_1.pdf", "merged", "ar")).toBe("محاضرة_1_مدمج.pdf");
  expect(newName("محاضرة_1.PDF", "pages", "ar")).toBe("محاضرة_1_صفحات.pdf");
  expect(newName("Lecture 1.pdf", "merged", "ar")).toBe("Lecture 1-merged.pdf");
  expect(newName("محاضرة.pdf", "pages", "en")).toBe("محاضرة-pages.pdf");
  expect(newName("%D9%88.pdf", "merged", "ar")).toBe("و_مدمج.pdf");
});
