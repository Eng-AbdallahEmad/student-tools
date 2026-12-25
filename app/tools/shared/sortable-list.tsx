import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";

import { Button, IconButton } from "../../components/button";
import { Icon } from "../../components/icon";
import type { Localized } from "../../i18n/locales";

// A list whose order the student decides: files, pages or images. Each row has
// a bubble with its place, a grip for dragging, and buttons that do the same.

const ar = {
  /** Above the list. */
  howTo: "تغيير الترتيب بالسحب أو بالأسهم.",
  moveUp: (name: string) => `نقل إلى أعلى: ${name}`,
  moveDown: (name: string) => `نقل إلى أسفل: ${name}`,
  remove: (name: string) => `حذف من القائمة: ${name}`,
  /** Said after a move. */
  nowAt: (name: string, place: number, total: number) =>
    `${name}، الموضع الآن ${place} من ${total}`,
  undo: "تراجع",
};

export type SortableText = typeof ar;

const en: SortableText = {
  howTo: "Drag to change the order, or use the arrows.",
  moveUp: (name) => `Move up: ${name}`,
  moveDown: (name) => `Move down: ${name}`,
  remove: (name) => `Remove from the list: ${name}`,
  nowAt: (name, place, total) => `${name} is now ${place} of ${total}`,
  undo: "Undo",
};

export const sortableText: Localized<SortableText> = { ar, en };

type Key = string | number;
type Direction = "up" | "down";

/**
 * The parts of a row. In a long list they must stay the same functions, so that
 * a change in one row does not draw all the others again.
 */
interface Parts<Item> {
  /** What the row shows beside its bubble. */
  children: (item: Item) => ReactNode;
  /** A small picture of 88 px, between the bubble and the rest. */
  picture?: (item: Item) => ReactNode;
  /**
   * A short fact below the row's content, beside the buttons. With a picture, a
   * phone has no room for it.
   */
  meta?: (item: Item) => ReactNode;
  /** More buttons of 44 px, before the arrows. */
  tools?: (item: Item, name: string) => ReactNode;
}

interface SortableProps<Item> extends Parts<Item> {
  t: SortableText;
  /** What the list holds, for screen readers. */
  label: string;
  items: Item[];
  keyOf: (item: Item) => Key;
  /** How a row is called in the names of its buttons. */
  nameOf: (item: Item) => string;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
}

interface RowProps<Item> extends Parts<Item> {
  t: SortableText;
  item: Item;
  itemKey: Key;
  name: string;
  isFirst: boolean;
  isLast: boolean;
  /** The numbers have three digits. */
  dense: boolean;
  held: boolean;
  onStep: (key: Key, direction: Direction) => void;
  onRemove: (key: Key) => void;
  onGrab: (event: PointerEvent, key: Key) => void;
}

const plain = "desk:grid-cols-[3rem_2.75rem_minmax(0,1fr)_auto]";
const withPicture = "desk:grid-cols-[3rem_2.75rem_88px_minmax(0,1fr)_auto]";

function PlainRow<Item>({
  t,
  item,
  itemKey: key,
  name,
  isFirst,
  isLast,
  dense,
  held,
  children,
  picture,
  meta,
  tools,
  onStep,
  onRemove,
  onGrab,
}: RowProps<Item>) {
  // One row has no order that could change.
  const alone = isFirst && isLast;
  const content = (
    <div className="min-w-0 self-center desk:order-1">{children(item)}</div>
  );
  const controls = (
    <div className="flex min-w-0 flex-wrap items-center justify-between desk:order-2 desk:gap-x-6">
      {meta && (
        <div
          className={`min-w-0 text-note text-ink-quiet desk:text-small ${picture ? "hidden desk:block" : ""}`}
        >
          {meta(item)}
        </div>
      )}
      <div className="ms-auto -me-2.5 flex flex-wrap justify-end">
        {tools?.(item, name)}
        {!alone && (
          <>
            <IconButton
              icon="arrowUp"
              label={t.moveUp(name)}
              data-move="up"
              disabled={isFirst}
              onClick={() => onStep(key, "up")}
            />
            <IconButton
              icon="arrowDown"
              label={t.moveDown(name)}
              data-move="down"
              disabled={isLast}
              onClick={() => onStep(key, "down")}
            />
          </>
        )}
        <IconButton
          icon="close"
          label={t.remove(name)}
          onClick={() => onRemove(key)}
        />
      </div>
    </div>
  );
  return (
    <li
      className={`grid grid-cols-[2.375rem_minmax(0,1fr)] gap-x-3 border-line [counter-increment:place] py-2 not-first:border-t-[1.5px] desk:items-center desk:gap-x-2.5 ${picture ? withPicture : plain} ${held ? "bg-tint" : ""}`}
    >
      {/* CSS counts the rows, so a move or a removal draws no other row again. */}
      <span
        aria-hidden="true"
        className={`figure grid size-9.5 place-items-center rounded-full border-2 leading-none before:content-[counter(place)] ${dense ? "text-note desk:text-body" : "text-lead desk:text-title"} desk:size-12 ${held ? "border-pencil bg-pencil text-ground" : "border-line text-line"}`}
      />
      {!picture && content}
      {/* The grip is for fingers and the mouse. The arrows do the same for
          everybody, so it is not in the way of the keyboard. */}
      {alone ? (
        <span />
      ) : (
        <span
          aria-hidden="true"
          data-grip
          onPointerDown={(event) => onGrab(event, key)}
          className={`grid size-11 touch-none place-items-center text-line select-none -ms-1 cursor-grab desk:ms-0 ${picture ? "row-start-2 desk:row-auto" : ""}`}
        >
          <Icon name="grip" />
        </span>
      )}
      {picture ? (
        // With large text, the words and the buttons move below the picture.
        <div className="col-start-2 row-span-2 row-start-1 flex min-w-0 flex-wrap items-center gap-x-3 desk:contents">
          <div className="desk:order-1">{picture(item)}</div>
          <div className="min-w-0 flex-1 basis-33 desk:contents">
            {content}
            {controls}
          </div>
        </div>
      ) : (
        controls
      )}
    </li>
  );
}
// memo() loses the type parameter, and this gives it back.
const Row = memo(PlainRow) as typeof PlainRow;

/** Near the edge of the window, a dragged row pulls the page along. */
const edge = 72;
const speed = 12;

/** How many rows are added at a time. */
const portion = 40;

export function SortableList<Item>(props: SortableProps<Item>) {
  const { t, label, items, keyOf, nameOf } = props;
  const { children, picture, meta, tools } = props;
  const list = useRef<HTMLOListElement>(null);
  const [dragged, setDragged] = useState<Key | null>(null);
  const [said, setSaid] = useState("");
  // Hundreds of rows at once would block a weak phone for seconds. The rest
  // comes in portions, and the page can answer between them.
  const [shown, setShown] = useState(portion);
  const total = items.length;
  useEffect(() => {
    if (shown >= total) return;
    const timer = setTimeout(() => setShown(shown + portion));
    return () => clearTimeout(timer);
  }, [shown, total]);
  /** How high the finger is now, while a row is dragged. */
  const height = useRef<number | null>(null);
  /** The order on the page is not yet the one that was asked for. */
  const moving = useRef(false);
  /** After a move by button, the same button of the same row gets the focus. */
  const focus = useRef<{ key: Key; direction: Direction } | null>(null);

  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
    moving.current = false;
    const wanted = focus.current;
    if (!wanted) return;
    focus.current = null;
    const index = items.findIndex((item) => keyOf(item) === wanted.key);
    const find = (direction: Direction) =>
      list.current?.children[index]?.querySelector<HTMLButtonElement>(
        `[data-move=${direction}]:enabled`,
      );
    // At the end of the list, only the other direction is left.
    const button =
      find(wanted.direction) ?? find(wanted.direction === "up" ? "down" : "up");
    button?.focus();
  });

  const placeOf = (key: Key) => {
    const { items, keyOf } = latest.current;
    return items.findIndex((item) => keyOf(item) === key);
  };
  const move = useCallback((from: number, to: number) => {
    const { t, items, nameOf, onMove } = latest.current;
    if (moving.current || to < 0 || to >= items.length) return;
    moving.current = true;
    setSaid(t.nowAt(nameOf(items[from]), to + 1, items.length));
    onMove(from, to);
  }, []);

  const step = useCallback(
    (key: Key, direction: Direction) => {
      const from = placeOf(key);
      focus.current = { key, direction };
      move(from, from + (direction === "up" ? -1 : 1));
    },
    [move],
  );
  const remove = useCallback(
    (key: Key) => latest.current.onRemove(placeOf(key)),
    [],
  );
  const grab = useCallback((event: PointerEvent, key: Key) => {
    if (event.button !== 0) return;
    // Without this, a mouse would select the text of the rows on its way.
    event.preventDefault();
    // The list holds the pointer. A row loses it when it moves in the page, and
    // would never hear that the student let go.
    list.current?.setPointerCapture(event.pointerId);
    height.current = event.clientY;
    setDragged(key);
  }, []);
  const drop = () => {
    height.current = null;
    setDragged(null);
  };

  // Runs for as long as a row is held, so it can also travel far.
  useEffect(() => {
    if (dragged === null) return;
    let request = 0;
    const tick = () => {
      request = requestAnimationFrame(tick);
      const y = height.current;
      if (y === null || moving.current) return;
      if (y < edge) window.scrollBy(0, -speed);
      else if (y > window.innerHeight - edge) window.scrollBy(0, speed);

      // It changes places with a neighbour whose middle it has passed.
      const from = placeOf(dragged);
      const row = list.current?.children[from];
      const middle = (neighbour?: Element | null) => {
        const box = neighbour?.getBoundingClientRect();
        return box && box.top + box.height / 2;
      };
      const above = middle(row?.previousElementSibling);
      const below = middle(row?.nextElementSibling);
      if (above !== undefined && y < above) move(from, from - 1);
      else if (below !== undefined && y > below) move(from, from + 1);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [dragged, move]);

  return (
    <div>
      <p role="status" className="sr-only">
        {said}
      </p>
      <ol
        ref={list}
        role="list"
        aria-label={label}
        onPointerMove={(event) => {
          if (height.current !== null) height.current = event.clientY;
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
        className={`[counter-reset:place] ${dragged === null ? "" : "cursor-grabbing"}`}
      >
        {items.slice(0, shown).map((item, index) => {
          const key = keyOf(item);
          return (
            <Row
              key={key}
              t={t}
              item={item}
              itemKey={key}
              name={nameOf(item)}
              isFirst={index === 0}
              isLast={index === items.length - 1}
              dense={items.length > 99}
              held={key === dragged}
              picture={picture}
              meta={meta}
              tools={tools}
              onStep={step}
              onRemove={remove}
              onGrab={grab}
            >
              {children}
            </Row>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Says what was removed, and brings it back. It takes the focus, because the
 * button that had it is gone together with its row.
 */
export function UndoNote({
  t,
  text,
  count,
  onUndo,
}: {
  t: SortableText;
  /** What the last removal took out. */
  text: ReactNode;
  /** How many removals there are. A new one moves the focus here. */
  count: number;
  onUndo: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(count);
  useEffect(() => {
    if (count > seen.current) box.current?.querySelector("button")?.focus();
    seen.current = count;
  }, [count]);
  return (
    <div ref={box} role="status">
      {count > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 border-t-[1.5px] border-line py-1">
          <div className="min-w-0 py-1.5 text-small">{text}</div>
          <span className="ms-auto -me-3">
            <Button variant="row" onClick={onUndo}>
              {t.undo}
            </Button>
          </span>
        </div>
      )}
    </div>
  );
}
