import { undo as undoLast, type Undoable } from "./order";

// The chosen files of a tool that makes one file out of many. Those that cannot
// be used leave the ordered list, so its numbers are true, and wait beside it.

/** A chosen file. With a problem, it cannot be used. */
export interface Usable {
  id: number;
  /** What was found in it. Missing until it was opened. */
  info?: unknown;
  problem?: unknown;
}

export interface UsableList<Item extends Usable> {
  list: Undoable<Item>;
  refused: Item[];
}

const isUnknown = ({ info, problem }: Usable) => !info && !problem;

/** At least one file was not opened yet, so nobody can say if it is usable. */
export const isChecking = (items: Usable[]) => items.some(isUnknown);

/**
 * Everything that still has to be opened, also what the student removed: an
 * undo can bring it back at any time. Opening ends with each step, so every way
 * back to the list has to start it again for these.
 */
export const unknownIn = <Item extends Usable>({ list }: UsableList<Item>) =>
  [
    ...list.items,
    ...list.removed.flatMap(({ out }) => out.map(({ item }) => item)),
  ].filter(isUnknown);

export const emptyList = <Item extends Usable>(): UsableList<Item> => ({
  list: { items: [], removed: [] },
  refused: [],
});

function sorted<Item extends Usable>({
  list,
  refused,
}: UsableList<Item>): UsableList<Item> {
  const bad = list.items.filter(({ problem }) => problem);
  if (bad.length === 0) return { list, refused };
  return {
    list: { ...list, items: list.items.filter(({ problem }) => !problem) },
    refused: [...refused, ...bad],
  };
}

export const addItems = <Item extends Usable>(
  { list, refused }: UsableList<Item>,
  items: Item[],
): UsableList<Item> =>
  sorted({ list: { ...list, items: [...list.items, ...items] }, refused });

/** What a file turned out to be. It may have been removed in the meantime. */
export function learn<Item extends Usable>(
  { list, refused }: UsableList<Item>,
  id: number,
  found: Partial<Item>,
): UsableList<Item> {
  const known = (item: Item) => (item.id === id ? { ...item, ...found } : item);
  return sorted({
    list: {
      items: list.items.map(known),
      removed: list.removed.map((removal) => ({
        ...removal,
        out: removal.out.map(({ item, index }) => ({
          item: known(item),
          index,
        })),
      })),
    },
    refused,
  });
}

export const undoItem = <Item extends Usable>({
  list,
  refused,
}: UsableList<Item>): UsableList<Item> =>
  sorted({ list: undoLast(list), refused });

/** Takes a refused file away, or back into the list for another try. */
export function dropRefused<Item extends Usable>(
  { list, refused }: UsableList<Item>,
  id: number,
  tryAgain = false,
): UsableList<Item> {
  const left = refused.filter((item) => item.id !== id);
  const again = tryAgain ? refused.filter((item) => item.id === id) : [];
  return {
    list: {
      ...list,
      items: [
        ...list.items,
        ...again.map((item) => ({ ...item, problem: undefined })),
      ],
    },
    refused: left,
  };
}
