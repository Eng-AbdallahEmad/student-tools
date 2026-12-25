import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import {
  Actions,
  Button,
  FileButton,
  IconButton,
} from "../../components/button";
import { ChoiceBubbles } from "../../components/choice-bubbles";
import { NumberedSection } from "../../components/sheet-section";
import { BlobImage } from "../shared/blob-image";
import { accept, Caption } from "../shared/image-parts";
import {
  cornerPoint,
  corners,
  directionOf,
  firstView,
  isWholeImage,
  largestFrame,
  moveCorner,
  moveFrame,
  placeView,
  ratioNames,
  ratioOf,
  reveal,
  scaleOf,
  switchFrame,
  turnedSize,
  turnFrame,
  wholeFrame,
  zoomAt,
  type Corner,
  type Frame,
  type Point,
  type RatioName,
  type Shape,
  type Size,
  type Turns,
  type View,
} from "./frame";
import type { CropText } from "./text";

/** What the student set, in pixels of the image. It survives the result. */
export interface Cut extends Shape {
  turns: Turns;
  /** Null until the editor knows how much of the image it can show. */
  frame: Frame | null;
}

export const firstCut: Cut = {
  ratio: "free",
  switched: false,
  turns: 0,
  frame: null,
};

interface Editing extends Shape {
  turns: Turns;
  frame: Frame;
  view: View;
}

type Grip = "frame" | Corner;

/** One finger or the mouse: what it holds, and where it took hold. */
type Drag =
  { grip: Grip; hold: Point; from: Frame } | { grip: "view"; hold: Point };

/** The frame can not get smaller than this on screen. Zooming in helps. */
const smallestOnScreen = 48;

function dragged(
  now: Editing,
  drag: Drag,
  at: Point,
  stage: Size,
  original: Size,
): Editing {
  const image = turnedSize(original, now.turns);
  const { view } = now;
  if (drag.grip === "view") {
    const moved = { ...view, x: at.x - drag.hold.x, y: at.y - drag.hold.y };
    return { ...now, view: placeView(moved, stage, image) };
  }
  const scale = scaleOf(view, stage, image);
  const to = {
    x: (at.x - view.x) / scale - drag.hold.x,
    y: (at.y - view.y) / scale - drag.hold.y,
  };
  const frame =
    drag.grip === "frame"
      ? moveFrame(now.frame, to, image)
      : moveCorner(drag.from, drag.grip, to, {
          image,
          ratio: ratioOf(now),
          smallest: smallestOnScreen / scale,
        });
  return { ...now, frame };
}

/** How far to move the view when a finger pulls at the edge of the stage. */
function pull({ x, y }: Point, { width, height }: Size): Point | null {
  const edge = 20;
  const speed = 8;
  const along = (value: number, length: number) =>
    value < edge ? speed : value > length - edge ? -speed : 0;
  const by = { x: along(x, width), y: along(y, height) };
  return by.x || by.y ? by : null;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

const arrows: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** The size of an element, whenever it changes. */
function useSize() {
  const [size, setSize] = useState<Size | null>(null);
  const watch = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = element;
      setSize((now) =>
        now?.width === width && now.height === height ? now : { width, height },
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [size, watch] as const;
}

export function CropEditor({
  t,
  preview,
  original,
  cut,
  onlyFirst,
  onCrop,
  onFiles,
  onBack,
}: {
  t: CropText;
  /** A small copy of the image. */
  preview: Blob;
  original: Size;
  cut: Cut;
  /** More than one image was chosen. */
  onlyFirst: boolean;
  onCrop: (cut: Cut & { frame: Frame }) => void;
  onFiles: (files: File[]) => void;
  /** Only when there is a result already, which is not lost. */
  onBack?: () => void;
}) {
  const [stage, watchStage] = useSize();
  const [state, setState] = useState<Editing | null>(null);
  const [asked, setAsked] = useState(false);
  const [announced, setAnnounced] = useState("");
  const element = useRef<HTMLDivElement>(null);
  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      element.current = node;
      return watchStage(node);
    },
    [watchStage],
  );
  const pointers = useRef(new Map<number, Point>());
  const drag = useRef<Drag | null>(null);
  const helpId = useId();

  // The stage is measured in the browser, so the first frame comes after it.
  const [measured, setMeasured] = useState<Size | null>(null);
  if (stage && stage !== measured) {
    setMeasured(stage);
    const turns = state?.turns ?? cut.turns;
    const image = turnedSize(original, turns);
    if (state) {
      setState({ ...state, view: placeView(state.view, stage, image) });
    } else {
      const first = firstView(stage, image, ratioOf(cut), cut.frame);
      setState({
        ratio: cut.ratio,
        switched: cut.switched,
        turns,
        view: first.view,
        frame: first.frame,
      });
    }
  }

  const change = useCallback(
    (next: (now: Editing, stage: Size, image: Size) => Editing) => {
      if (!stage) return;
      setState(
        (now) => now && next(now, stage, turnedSize(original, now.turns)),
      );
    },
    [stage, original],
  );

  // The page itself never zooms while two fingers are on the stage.
  useEffect(() => {
    const target = element.current;
    if (!target) return;
    const zoomByWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const box = target.getBoundingClientRect();
      const at = { x: event.clientX - box.x, y: event.clientY - box.y };
      const factor = Math.exp(-event.deltaY / 100);
      change((now, room, image) => ({
        ...now,
        view: zoomAt(now.view, now.view.zoom * factor, at, room, image),
      }));
    };
    const ignore = (event: Event) => event.preventDefault();
    target.addEventListener("wheel", zoomByWheel, { passive: false });
    // Only Safari has these, and there they would zoom the page.
    target.addEventListener("gesturestart", ignore);
    return () => {
      target.removeEventListener("wheel", zoomByWheel);
      target.removeEventListener("gesturestart", ignore);
    };
  }, [change]);

  // At the edge of the stage, the image moves on under the finger. This is how
  // one thumb frames a part that is larger than the view.
  useEffect(() => {
    let request = 0;
    const tick = () => {
      request = requestAnimationFrame(tick);
      const held = drag.current;
      const [at] = pointers.current.values();
      if (!held || held.grip === "view" || pointers.current.size !== 1) return;
      change((now, room, image) => {
        const by = pull(at, room);
        if (!by) return now;
        const view = placeView(
          { ...now.view, x: now.view.x + by.x, y: now.view.y + by.y },
          room,
          image,
        );
        return view.x === now.view.x && view.y === now.view.y
          ? now
          : dragged({ ...now, view }, held, at, room, original);
      });
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [change, original]);

  // A screen reader hears the size when the frame has come to rest.
  const image = turnedSize(original, state?.turns ?? cut.turns);
  const whole = state && wholeFrame(state.frame, image);
  const sizeText = whole ? t.size(whole.width, whole.height) : "";
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(sizeText), 600);
    return () => clearTimeout(timer);
  }, [sizeText]);

  const pointOf = (event: PointerEvent): Point => {
    const box = element.current!.getBoundingClientRect();
    return { x: event.clientX - box.x, y: event.clientY - box.y };
  };

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!state || !stage || event.button !== 0) return;
    const at = pointOf(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, at);
    // A second finger zooms, so the first one lets go of the frame.
    if (pointers.current.size > 1) {
      drag.current = null;
      return;
    }
    const target = event.target as HTMLElement;
    const grip = target.closest<HTMLElement>("[data-grip]")?.dataset.grip as
      Grip | undefined;
    const { view, frame } = state;
    if (!grip) {
      drag.current = {
        grip: "view",
        hold: { x: at.x - view.x, y: at.y - view.y },
      };
      return;
    }
    const scale = scaleOf(view, stage, image);
    const taken = grip === "frame" ? frame : cornerPoint(frame, grip);
    drag.current = {
      grip,
      from: frame,
      hold: {
        x: (at.x - view.x) / scale - taken.x,
        y: (at.y - view.y) / scale - taken.y,
      },
    };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    const before = [...pointers.current.values()];
    const at = pointOf(event);
    pointers.current.set(event.pointerId, at);
    const now = [...pointers.current.values()];
    if (now.length === 2) {
      const [a, b] = now;
      const grow = distance(a, b) / Math.max(1, distance(before[0], before[1]));
      const from = middle(before[0], before[1]);
      const to = middle(a, b);
      change((current, room, size) => {
        const moved = {
          ...current.view,
          x: current.view.x + to.x - from.x,
          y: current.view.y + to.y - from.y,
        };
        const zoom = current.view.zoom * grow;
        return { ...current, view: zoomAt(moved, zoom, to, room, size) };
      });
      return;
    }
    const held = drag.current;
    if (!held) return;
    setAsked(false);
    change((current, room) => dragged(current, held, at, room, original));
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    drag.current = null;
  }

  function onKeyDown(event: KeyboardEvent, grip: Grip) {
    const arrow = arrows[event.key];
    if (!arrow) return;
    event.preventDefault();
    setAsked(false);
    change((now, room, size) => {
      const step = event.shiftKey
        ? 1
        : Math.max(1, Math.max(size.width, size.height) / 100);
      const corner = grip === "frame" ? null : grip;
      const point = corner ? cornerPoint(now.frame, corner) : now.frame;
      const to = {
        x: point.x + arrow.x * step,
        y: point.y + arrow.y * step,
      };
      const scale = scaleOf(now.view, room, size);
      const frame = corner
        ? moveCorner(now.frame, corner, to, {
            image: size,
            ratio: ratioOf(now),
            smallest: smallestOnScreen / scale,
          })
        : moveFrame(now.frame, to, size);
      const seen = corner
        ? cornerPoint(frame, corner)
        : { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };
      return { ...now, frame, view: reveal(now.view, seen, room, size) };
    });
  }

  const zoomBy = (factor: number) =>
    change((now, room, size) => {
      const scale = scaleOf(now.view, room, size);
      const { frame, view } = now;
      // Towards the middle of the frame, because that is what matters.
      const at = {
        x: view.x + (frame.x + frame.width / 2) * scale,
        y: view.y + (frame.y + frame.height / 2) * scale,
      };
      const near = zoomAt(view, view.zoom * factor, at, room, size);
      const centre = {
        x: frame.x + frame.width / 2,
        y: frame.y + frame.height / 2,
      };
      return { ...now, view: reveal(near, centre, room, size) };
    });

  const turnOnce = () => {
    setAsked(false);
    change((now, room, size) => {
      const turns = ((now.turns + 1) % 4) as Turns;
      const next = turnedSize(original, turns);
      const frame = turnFrame(now.frame, size, ratioOf(now));
      const { view } = firstView(room, next, null);
      const centre = {
        x: frame.x + frame.width / 2,
        y: frame.y + frame.height / 2,
      };
      return { ...now, turns, frame, view: reveal(view, centre, room, next) };
    });
  };

  const chooseRatio = (ratio: RatioName) => {
    setAsked(false);
    change((now, room, size) => {
      const shape = { ratio, switched: false };
      const value = ratioOf(shape);
      if (value === null) return { ...now, ...shape };
      const first = firstView(room, size, value);
      const frame =
        first.view.zoom > 1 ? first.frame : largestFrame(size, value);
      return { ...now, ...shape, view: first.view, frame };
    });
  };

  const switchDirection = () => {
    setAsked(false);
    change((now, room, size) => {
      const shape = { ratio: now.ratio, switched: !now.switched };
      const value = ratioOf(shape);
      if (value === null) return now;
      const frame = switchFrame(now.frame, value, size);
      const centre = {
        x: frame.x + frame.width / 2,
        y: frame.y + frame.height / 2,
      };
      return {
        ...now,
        ...shape,
        frame,
        view: reveal(now.view, centre, room, size),
      };
    });
  };

  const crop = () => {
    if (!state || !whole) return;
    if (isWholeImage(whole, image) && state.turns === 0) {
      setAsked(true);
      return;
    }
    const { ratio, switched, turns } = state;
    onCrop({ ratio, switched, turns, frame: whole });
  };

  const { ratio, switched } = state ?? cut;
  const direction = directionOf({ ratio, switched });
  const opposite = direction === "wide" ? "upright" : "wide";
  const note =
    ratio === "square"
      ? t.squareNote
      : ratio === "4x6" && direction === "upright"
        ? t.cardNote
        : direction
          ? t.isNow[direction]
          : t.hint;

  return (
    <NumberedSection number={2} title={t.part}>
      {onlyFirst && <p className="text-note font-bold">{t.onlyFirst}</p>}
      {/* Left to right in both languages, like the image itself. */}
      <div
        ref={attach}
        dir="ltr"
        role="application"
        aria-label={t.editor}
        aria-describedby={helpId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className="relative h-[clamp(15rem,100svh-21.5rem,30rem)] desk:h-[clamp(15rem,100svh-27.5rem,34rem)] touch-none overflow-hidden bg-tint select-none"
      >
        {state && stage && (
          <Stage
            t={t}
            state={state}
            stage={stage}
            original={original}
            preview={preview}
            onKeyDown={onKeyDown}
          />
        )}
      </div>
      <p id={helpId} className="sr-only">
        {t.help}
      </p>
      <p role="status" className="sr-only">
        {announced}
      </p>
      <div className="flex flex-wrap items-center gap-x-1">
        <p className="me-auto font-bold">
          <bdi dir="ltr">{sizeText || "\u00a0"}</bdi>
        </p>
        <IconButton icon="turn" label={t.turn} onClick={turnOnce} />
        <IconButton
          icon="minus"
          label={t.farther}
          onClick={() => zoomBy(1 / 1.5)}
        />
        <IconButton icon="plus" label={t.closer} onClick={() => zoomBy(1.5)} />
      </div>
      <fieldset className="min-w-0">
        <legend className="sr-only">{t.ratio}</legend>
        <ChoiceBubbles
          name="crop-ratio"
          dense
          value={ratio}
          onChange={(value) => chooseRatio(value as RatioName)}
          choices={ratioNames.map((name) => ({
            value: name,
            label: t.ratioName({
              ratio: name,
              switched: name === ratio && switched,
            }),
          }))}
        />
        {/* As high as its button, so the page below never jumps. */}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-2">
          {asked ? (
            <p role="alert" className="text-note font-bold text-warning">
              {t.nothing}
            </p>
          ) : (
            <Caption>{note}</Caption>
          )}
          {direction && (
            <span className="-me-3">
              <Button variant="row" icon="switch" onClick={switchDirection}>
                {t.switchTo[opposite]}
              </Button>
            </span>
          )}
        </div>
      </fieldset>
      <Actions>
        <Button onClick={crop}>{t.run}</Button>
        <FileButton variant="secondary" accept={accept} onFiles={onFiles}>
          {t.chooseOther}
        </FileButton>
        {onBack && (
          <Button variant="secondary" onClick={onBack}>
            {t.backToEarlier}
          </Button>
        )}
      </Actions>
    </NumberedSection>
  );
}

/** The image with the frame on it. Everything here is placed in pixels. */
function Stage({
  t,
  state: { view, frame, turns },
  stage,
  original,
  preview,
  onKeyDown,
}: {
  t: CropText;
  state: Editing;
  stage: Size;
  original: Size;
  preview: Blob;
  onKeyDown: (event: KeyboardEvent, grip: Grip) => void;
}) {
  const image = turnedSize(original, turns);
  const scale = scaleOf(view, stage, image);
  const at = (x: number, y: number, width: number, height: number) => ({
    transform: `translate(${x}px, ${y}px)`,
    width,
    height,
  });
  const box = {
    x: frame.x * scale,
    y: frame.y * scale,
    width: frame.width * scale,
    height: frame.height * scale,
  };
  // The handles of a very small frame move outwards, so they never overlap.
  const apart = (length: number) =>
    Math.max(0, (smallestOnScreen - length) / 2);
  return (
    <>
      <div
        className="absolute start-0 top-0 overflow-hidden"
        style={at(view.x, view.y, image.width * scale, image.height * scale)}
      >
        <BlobImage
          blob={preview}
          alt=""
          draggable={false}
          className="absolute start-1/2 top-1/2 max-w-none"
          style={{
            width: original.width * scale,
            height: original.height * scale,
            transform: `translate(-50%, -50%) rotate(${turns * 90}deg)`,
          }}
        />
        <div
          className="crop-shade absolute start-0 top-0"
          style={at(box.x, box.y, box.width, box.height)}
        />
      </div>
      <button
        type="button"
        data-grip="frame"
        aria-label={t.frame}
        onKeyDown={(event) => onKeyDown(event, "frame")}
        className="absolute start-0 top-0 cursor-move border-2 border-ground outline-2 outline-ink focus-visible:outline-6"
        style={at(view.x + box.x, view.y + box.y, box.width, box.height)}
      />
      {corners.map((corner) => {
        const right = corner.endsWith("r");
        const bottom = corner.startsWith("b");
        const x =
          view.x +
          box.x +
          (right ? box.width + apart(box.width) : -apart(box.width));
        const y =
          view.y +
          box.y +
          (bottom ? box.height + apart(box.height) : -apart(box.height));
        return (
          <button
            key={corner}
            type="button"
            data-grip={corner}
            aria-label={t.corners[corner]}
            onKeyDown={(event) => onKeyDown(event, corner)}
            className={`group absolute start-0 top-0 grid size-11 place-items-center outline-none ${right === bottom ? "cursor-nwse-resize" : "cursor-nesw-resize"}`}
            style={{ transform: `translate(${x - 22}px, ${y - 22}px)` }}
          >
            <span className="size-4.5 border-2 border-ground bg-ink outline-2 outline-ink group-focus-visible:size-7 group-active:size-7" />
          </button>
        );
      })}
    </>
  );
}
