import { undo as undoLast, type Undoable } from "./order";

// The chosen files of a tool that makes one file out of many. Those that cannot
// be used leave the ordered list, so its numbers are true, and wait beside it.

/** A chosen file. With a problem, it cannot be used. */
export interface Usable {
  id: number;
  problem?: unknown;
}

export interface UsableList<Item extends Usable> {
  list: Undoable<Item>;
  refused: Item[];
}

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
