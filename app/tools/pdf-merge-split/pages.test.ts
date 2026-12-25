import { expect, test } from "vitest";

import { keep, remove } from "../shared/order";
import { fileFrom, type PdfFile } from "./files";
import {
  isEdited,
  pagesFor,
  picksFrom,
  turnPage,
  undoPages,
  type PageList,
} from "./pages";

const pdf = (id: number, pages: number): PdfFile => ({
  ...fileFrom(new File(["x"], `${id}.pdf`), id),
  info: {
    pages: Array.from({ length: pages }, () => ({ width: 1, height: 1 })),
    loses: { form: false, bookmarks: false, signature: false },
  },
});
const one = pdf(1, 3);
const two = pdf(2, 2);
/** "1.3" is page 3 of file 1. */
const show = ({ items }: PageList) =>
  items.map(({ file, page }) => `${file}.${page + 1}`).join(" ");

test("the pages start in the order of the files", () => {
  const pages = pagesFor([two, one]);
  expect(show(pages)).toBe("2.1 2.2 1.1 1.2 1.3");
  expect(new Set(pages.items.map(({ id }) => id)).size).toBe(5);
  expect(isEdited(pages, [two, one])).toBe(false);
});

test("a new order of the files counts while no page was changed", () => {
  const pages = pagesFor([one, two]);
  expect(show(pagesFor([two, one], { pages, files: [one, two] }))).toBe(
    "2.1 2.2 1.1 1.2 1.3",
  );
});

test("four turns are no change", () => {
  let pages = pagesFor([two]);
  const { id } = pages.items[0];
  pages = turnPage(pages, id);
  expect(isEdited(pages, [two])).toBe(true);
  pages = turnPage(turnPage(turnPage(pages, id), id), id);
  expect(isEdited(pages, [two])).toBe(false);
});

test("changed pages stay when files come and go", () => {
  const pages = keep(pagesFor([one, two]), [4, 0, 1]);
  expect(show(pages)).toBe("2.2 1.1 1.2");
  const before = { pages, files: [one, two] };
  const more = pagesFor([one, two, pdf(3, 1)], before);
  expect(show(more)).toBe("2.2 1.1 1.2 3.1");
  // The undo brings back what was left out, and keeps the new file.
  expect(show(undoPages(more))).toBe("1.1 1.2 1.3 2.1 2.2 3.1");

  const less = pagesFor([one], before);
  expect(show(less)).toBe("1.1 1.2");
  expect(show(undoPages(less))).toBe("1.1 1.2 1.3");
});

test("only the files that are used go to the worker", () => {
  let pages = pagesFor([one, two]);
  pages = turnPage(pages, pages.items[4].id);
  pages = remove(pages, ({ file }) => file === 1);
  const { files, picks } = picksFrom([one, two], pages);
  expect(files).toEqual([two]);
  expect(picks).toEqual([
    { file: 0, page: 0, turns: 0 },
    { file: 0, page: 1, turns: 1 },
  ]);
});
