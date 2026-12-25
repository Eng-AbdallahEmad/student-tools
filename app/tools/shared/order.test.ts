import { expect, test } from "vitest";

import { keep, moveTo, remove, undo, type Undoable } from "./order";

interface Letter {
  id: number;
  letter: string;
}
const list = (text: string): Undoable<Letter> => ({
  items: [...text].map((letter, id) => ({ id, letter })),
  removed: [],
});
const text = ({ items }: Undoable<Letter>) =>
  items.map(({ letter }) => letter).join("");

test("a move keeps the order of the others", () => {
  expect(moveTo([..."abcd"], 0, 2).join("")).toBe("bcad");
  expect(moveTo([..."abcd"], 3, 0).join("")).toBe("dabc");
  expect(moveTo([..."abcd"], 1, 99).join("")).toBe("acdb");
  const same = [..."abcd"];
  expect(moveTo(same, 2, 2)).toBe(same);
  expect(moveTo(same, 9, 0)).toBe(same);
});

test("every removal can be undone, the latest first", () => {
  const one = remove(list("abcde"), ({ letter }) => letter === "b");
  const two = remove(one, ({ letter }) => "ae".includes(letter));
  expect(text(two)).toBe("cd");
  expect(text(undo(two))).toBe("acde");
  expect(text(undo(undo(two)))).toBe("abcde");
  const nothing = undo(undo(undo(two)));
  expect(text(nothing)).toBe("abcde");
  expect(nothing.removed).toEqual([]);
});

test("an undo keeps what changed after the removal", () => {
  const removed = remove(list("abcd"), ({ letter }) => letter === "d");
  const moved = { ...removed, items: moveTo(removed.items, 0, 2) };
  expect(text(undo(moved))).toBe("bcad");
});

test("removing nothing is not something to undo", () => {
  expect(remove(list("ab"), () => false).removed).toEqual([]);
  expect(keep(list("ab"), [0, 1]).removed).toEqual([]);
});

test("keeping some in a new order can be undone, with what changed since", () => {
  const kept = keep(list("abcde"), [4, 0, 1]);
  expect(text(kept)).toBe("eab");
  expect(text(undo(kept))).toBe("abcde");

  const changed = {
    ...kept,
    items: kept.items.map((item) =>
      item.letter === "a" ? { ...item, letter: "A" } : item,
    ),
  };
  const less = remove(changed, ({ letter }) => letter === "b");
  expect(text(less)).toBe("eA");
  expect(text(undo(undo(less)))).toBe("Abcde");

  // Only a new order, with nothing left out.
  expect(text(undo(keep(list("ab"), [1, 0])))).toBe("ab");
});

test("an undone order keeps what was added after it, at the end", () => {
  const sorted = keep(list("cab"), [1, 2, 0]);
  const more = {
    ...sorted,
    items: [...sorted.items, { id: 7, letter: "x" }, { id: 8, letter: "y" }],
  };
  expect(text(undo(more))).toBe("cabxy");
});
