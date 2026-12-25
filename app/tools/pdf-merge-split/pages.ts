import { undo, type Undoable } from "../shared/order";
import type { PagePick } from "./document";
import type { PdfFile } from "./files";

// The second step, for students who need single pages: which pages go into the
// new file, in which order and which way up.

export interface PageItem {
  id: number;
  /** The id of the file that it comes from. */
  file: number;
  /** Which page of that file, counted from 0. */
  page: number;
  /** Quarter turns to the right. Never goes back to 0, so it turns onwards. */
  turns: number;
}

export type PageList = Undoable<PageItem>;

const pagesOf = ({ id: file, info }: PdfFile): PageItem[] =>
  (info?.pages ?? []).map((_, page) => ({
    id: file * 100_000 + page,
    file,
    page,
    turns: 0,
  }));

const allPages = (files: PdfFile[]): PageList => ({
  items: files.flatMap(pagesOf),
  removed: [],
});

/** Did the student change anything about the pages? */
export function isEdited(pages: PageList, files: PdfFile[]): boolean {
  const { items } = allPages(files);
  return (
    pages.items.length !== items.length ||
    pages.items.some(
      ({ id, turns }, index) => id !== items[index].id || turns % 4 !== 0,
    )
  );
}

/**
 * The pages for the files as they are now. Nothing that the student did is
 * lost: pages of new files go to the end, and only those of removed files leave.
 */
export function pagesFor(
  files: PdfFile[],
  before?: { pages: PageList; files: PdfFile[] },
): PageList {
  if (!before || !isEdited(before.pages, before.files)) return allPages(files);
  const now = new Set(files.map(({ id }) => id));
  const old = new Set(before.files.map(({ id }) => id));
  const stays = ({ file }: PageItem) => now.has(file);
  const { items, removed } = before.pages;
  return {
    items: [
      ...items.filter(stays),
      ...files.filter(({ id }) => !old.has(id)).flatMap(pagesOf),
    ],
    removed: removed
      .map((removal) => ({
        ...removal,
        out: removal.out.filter(({ item }) => stays(item)),
      }))
      .filter(({ out, order }) => out.length > 0 || order),
  };
}

export const turnPage = (
  { items, removed }: PageList,
  id: number,
): PageList => ({
  items: items.map((item) =>
    item.id === id ? { ...item, turns: item.turns + 1 } : item,
  ),
  removed,
});

/**
 * Pages of files that were added later are not part of an older order, and the
 * shared undo would drop them. They stay at the end.
 */
export function undoPages(pages: PageList): PageList {
  const next = undo(pages);
  const back = new Set(next.items.map(({ id }) => id));
  const later = pages.items.filter(({ id }) => !back.has(id));
  return { ...next, items: [...next.items, ...later] };
}

/** What to copy, with files as places in the list that the worker gets. */
export function picksFrom(files: PdfFile[], { items }: PageList) {
  const used = files.filter(({ id }) => items.some(({ file }) => file === id));
  const places = new Map(used.map(({ id }, index) => [id, index]));
  const picks = items.map(({ file, page, turns }): PagePick => ({
    file: places.get(file) ?? 0,
    page,
    turns: turns % 4,
  }));
  return { files: used, picks };
}
