// The math of the crop editor. A frame is measured in pixels of the image as
// it lies on screen, after the turns. A view says where the image is drawn.

export interface Size {
  width: number;
  height: number;
}
export interface Point {
  x: number;
  y: number;
}
export type Frame = Point & Size;

/**
 * Width divided by height, as each ratio starts. Null means that the student is
 * free. A 4x6 photo for papers stands upright, and the others lie.
 */
const ratios = {
  free: null,
  square: 1,
  "4:3": 4 / 3,
  "16:9": 16 / 9,
  "4x6": 4 / 6,
} as const;
export type RatioName = keyof typeof ratios;
export const ratioNames = Object.keys(ratios) as RatioName[];

/** The ratio that is chosen. Switched: upright instead of wide, or back. */
export interface Shape {
  ratio: RatioName;
  switched: boolean;
}

export function ratioOf({ ratio, switched }: Shape): number | null {
  const value = ratios[ratio];
  return value !== null && switched ? 1 / value : value;
}

/** Null when the shape has no direction: a square, or a free frame. */
export function directionOf(shape: Shape): "upright" | "wide" | null {
  const ratio = ratioOf(shape);
  if (ratio === null || ratio === 1) return null;
  return ratio < 1 ? "upright" : "wide";
}

/** Quarter turns to the right. */
export type Turns = 0 | 1 | 2 | 3;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const turnedSize = ({ width, height }: Size, turns: Turns): Size =>
  turns % 2 === 1 ? { width: height, height: width } : { width, height };

/** The largest frame with this ratio, in the middle. */
export function largestFrame(image: Size, ratio: number | null): Frame {
  if (ratio === null) return { x: 0, y: 0, ...image };
  const width = Math.min(image.width, image.height * ratio);
  const height = width / ratio;
  return {
    x: (image.width - width) / 2,
    y: (image.height - height) / 2,
    width,
    height,
  };
}

export const moveFrame = (frame: Frame, to: Point, image: Size): Frame => ({
  ...frame,
  x: clamp(to.x, 0, image.width - frame.width),
  y: clamp(to.y, 0, image.height - frame.height),
});

/** top or bottom, then start or end of the line, from left to right. */
export const corners = ["tl", "tr", "bl", "br"] as const;
export type Corner = (typeof corners)[number];

const isRight = (corner: Corner) => corner === "tr" || corner === "br";
const isBottom = (corner: Corner) => corner === "bl" || corner === "br";

export const cornerPoint = (frame: Frame, corner: Corner): Point => ({
  x: isRight(corner) ? frame.x + frame.width : frame.x,
  y: isBottom(corner) ? frame.y + frame.height : frame.y,
});

/**
 * Moves one corner to a point. The opposite corner stays where it is, and the
 * frame never leaves the image or gets smaller than `smallest`.
 */
export function moveCorner(
  frame: Frame,
  corner: Corner,
  to: Point,
  {
    image,
    ratio,
    smallest,
  }: { image: Size; ratio: number | null; smallest: number },
): Frame {
  const right = isRight(corner);
  const bottom = isBottom(corner);
  const fixed = {
    x: right ? frame.x : frame.x + frame.width,
    y: bottom ? frame.y : frame.y + frame.height,
  };
  const room = {
    width: right ? image.width - fixed.x : fixed.x,
    height: bottom ? image.height - fixed.y : fixed.y,
  };
  let width = right ? to.x - fixed.x : fixed.x - to.x;
  let height = bottom ? to.y - fixed.y : fixed.y - to.y;
  if (ratio === null) {
    width = clamp(width, Math.min(smallest, room.width), room.width);
    height = clamp(height, Math.min(smallest, room.height), room.height);
  } else {
    // Halfway between what both directions ask for, so it feels the same in
    // each of them.
    const most = Math.min(room.width, room.height * ratio);
    const least = Math.min(most, Math.max(smallest, smallest * ratio));
    width = clamp((width + height * ratio) / 2, least, most);
    height = width / ratio;
  }
  return {
    x: right ? fixed.x : fixed.x - width,
    y: bottom ? fixed.y : fixed.y - height,
    width,
    height,
  };
}

/** Another ratio around the same middle, with the same area if there is room. */
function reshape(frame: Frame, ratio: number, image: Size): Frame {
  const width = Math.min(
    Math.sqrt(frame.width * frame.height * ratio),
    image.width,
    image.height * ratio,
  );
  return around(frame, { width, height: width / ratio }, image);
}

/** A frame of this size, with its middle as close to the old one as it can. */
const around = (frame: Frame, { width, height }: Size, image: Size): Frame =>
  moveFrame(
    { x: 0, y: 0, width, height },
    {
      x: frame.x + (frame.width - width) / 2,
      y: frame.y + (frame.height - height) / 2,
    },
    image,
  );

/**
 * From wide to upright, or back. A frame that was as large as possible stays as
 * large as possible, so switching twice changes nothing.
 */
export function switchFrame(frame: Frame, ratio: number, image: Size): Frame {
  const before = largestFrame(image, 1 / ratio);
  return frame.width >= before.width - 1
    ? around(frame, largestFrame(image, ratio), image)
    : reshape(frame, ratio, image);
}

/** The frame around the same part, after the image turned right once. */
export function turnFrame(
  frame: Frame,
  image: Size,
  ratio: number | null,
): Frame {
  const turned: Frame = {
    x: image.height - frame.y - frame.height,
    y: frame.x,
    width: frame.height,
    height: frame.width,
  };
  // With a fixed ratio, the part would now be 3:4 instead of 4:3, for example.
  return ratio === null ? turned : reshape(turned, ratio, turnedSize(image, 1));
}

/** Whole pixels, and never outside the image. */
export function wholeFrame(frame: Frame, image: Size): Frame {
  const width = clamp(Math.round(frame.width), 1, image.width);
  const height = clamp(Math.round(frame.height), 1, image.height);
  return {
    x: clamp(Math.round(frame.x), 0, image.width - width),
    y: clamp(Math.round(frame.y), 0, image.height - height),
    width,
    height,
  };
}

export const isWholeImage = (frame: Frame, image: Size) => {
  const { width, height } = wholeFrame(frame, image);
  return width === image.width && height === image.height;
};

export interface View {
  /** 1 shows the whole image. */
  zoom: number;
  /** Where the top left corner of the image is on the stage. */
  x: number;
  y: number;
}

/** Room around the image, so that a handle on its edge can be touched. */
export const margin = 24;

const fit = (stage: Size, image: Size) =>
  Math.min(
    Math.max(1, stage.width - 2 * margin) / image.width,
    Math.max(1, stage.height - 2 * margin) / image.height,
  );

/** Pixels on screen for one pixel of the image. */
export const scaleOf = (view: View, stage: Size, image: Size) =>
  fit(stage, image) * view.zoom;

export const mostZoom = (stage: Size, image: Size) =>
  clamp(1 / fit(stage, image), 4, 12);

/** Keeps the image on the stage: in the middle, or without empty space. */
export function placeView(view: View, stage: Size, image: Size): View {
  const zoom = clamp(view.zoom, 1, mostZoom(stage, image));
  const scale = fit(stage, image) * zoom;
  const place = (at: number, room: number, length: number) =>
    length <= room - 2 * margin
      ? (room - length) / 2
      : clamp(at, room - margin - length, margin);
  return {
    zoom,
    x: place(view.x, stage.width, image.width * scale),
    y: place(view.y, stage.height, image.height * scale),
  };
}

/** Zooms, while the part of the image under `at` stays there. */
export function zoomAt(
  view: View,
  zoom: number,
  at: Point,
  stage: Size,
  image: Size,
): View {
  const next = clamp(zoom, 1, mostZoom(stage, image));
  const grow = next / view.zoom;
  return placeView(
    {
      zoom: next,
      x: at.x - (at.x - view.x) * grow,
      y: at.y - (at.y - view.y) * grow,
    },
    stage,
    image,
  );
}

/** Moves the view just far enough to show a point with some room around it. */
export function reveal(
  view: View,
  point: Point,
  stage: Size,
  image: Size,
): View {
  const scale = scaleOf(view, stage, image);
  const at = (value: number, offset: number, room: number) => {
    const shown = offset + value * scale;
    return offset + clamp(shown, margin, room - margin) - shown;
  };
  return placeView(
    {
      zoom: view.zoom,
      x: at(point.x, view.x, stage.width),
      y: at(point.y, view.y, stage.height),
    },
    stage,
    image,
  );
}

/**
 * The first view and frame. A very long screenshot would be a thin line, so it
 * starts closer, with a frame around the part that shows.
 */
export function firstView(
  stage: Size,
  image: Size,
  ratio: number | null,
  /** A frame from before, which the view has to show. */
  known?: Frame | null,
): { view: View; frame: Frame } {
  const shortSide = Math.min(image.width, image.height) * fit(stage, image);
  const zoom = clamp(120 / shortSide, 1, mostZoom(stage, image));
  const view = placeView({ zoom, x: margin, y: margin }, stage, image);
  if (known) {
    const middle = {
      x: known.x + known.width / 2,
      y: known.y + known.height / 2,
    };
    return { view: reveal(view, middle, stage, image), frame: known };
  }
  const frame = largestFrame(image, ratio);
  if (zoom === 1) return { view, frame };
  const scale = scaleOf(view, stage, image);
  const seen = {
    width: Math.min(image.width, (stage.width - 2 * margin) / scale),
    height: Math.min(image.height, (stage.height - 2 * margin) / scale),
  };
  return { view, frame: { ...largestFrame(seen, ratio), x: 0, y: 0 } };
}
