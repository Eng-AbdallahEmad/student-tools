// Changing the order of a list, and taking things out of it with a way back.

/** Moves one thing to another place. The others keep their order. */
export function moveTo<Item>(items: Item[], from: number, to: number): Item[] {
  const place = Math.max(0, Math.min(items.length - 1, to));
  if (from === place || items[from] === undefined) return items;
  const next = items.filter((_, index) => index !== from);
  next.splice(place, 0, items[from]);
  return next;
}

interface Named {
  id: number;
}

/** What was taken out in one go. */
export interface Removal<Item> {
  out: { item: Item; index: number }[];
  /** Everything as it stood before, when the order changed too. */
  order?: number[];
}

export interface Undoable<Item> {
  items: Item[];
  /** The latest one last. Each undo brings one of them back. */
  removed: Removal<Item>[];
}

export function remove<Item>(
  { items, removed }: Undoable<Item>,
  isRemoved: (item: Item, index: number) => boolean,
): Undoable<Item> {
  const out = items
    .map((item, index) => ({ item, index }))
    .filter(({ item, index }) => isRemoved(item, index));
  if (out.length === 0) return { items, removed };
  const gone = new Set(out.map(({ index }) => index));
  return {
    items: items.filter((_, index) => !gone.has(index)),
    removed: [...removed, { out }],
  };
}

/** Keeps only the things at these places, in this order. */
export function keep<Item extends Named>(
  { items, removed }: Undoable<Item>,
  places: number[],
): Undoable<Item> {
  if (
    places.length === items.length &&
    places.every((place, index) => place === index)
  ) {
    return { items, removed };
  }
  const kept = new Set(places);
  const out = items
    .map((item, index) => ({ item, index }))
    .filter(({ index }) => !kept.has(index));
  return {
    items: places.map((place) => items[place]),
    removed: [...removed, { out, order: items.map(({ id }) => id) }],
  };
}

/**
 * Brings the last removal back to where it was. What the student changed after
 * it stays, such as the order of the others.
 */
export function undo<Item extends Named>({
  items,
  removed,
}: Undoable<Item>): Undoable<Item> {
  const last = removed.at(-1);
  if (!last) return { items, removed };
  const rest = removed.slice(0, -1);
  if (last.order) {
    const all = [...items, ...last.out.map(({ item }) => item)];
    const byId = new Map(all.map((item) => [item.id, item]));
    const before = new Set(last.order);
    const next = last.order.flatMap((id) => byId.get(id) ?? []);
    // What was added since has no place in that order, so it stays at the end.
    next.push(...items.filter(({ id }) => !before.has(id)));
    return { items: next, removed: rest };
  }
  const next = [...items];
  for (const { item, index } of last.out) {
    next.splice(Math.min(index, next.length), 0, item);
  }
  return { items: next, removed: rest };
}
