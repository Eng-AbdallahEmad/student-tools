import { parseWhole } from "../shared/parse-number";
import { drawable } from "../shared/save-image";

export interface Size {
  width: number;
  height: number;
}

export type Goal =
  | { by: "percent"; percent: number }
  /** With a locked ratio only one of them is there, and the other follows. */
  | { by: "pixels"; width?: number; height?: number };

export const percents = [75, 50];
export const pixelRange = { min: 1, max: 10_000 };
export const percentRange = { min: 1, max: 400 };

type Side = "width" | "height";

/** The student's answer to question 1, as it stands in the form. */
export interface Answer {
  /** A ready percent, or something to type. */
  choice: number | "pixels" | "percent";
  /** Typed text, which can be empty or wrong. */
  width: string;
  height: string;
  percent: string;
  /** Keep the proportions of the image. */
  locked: boolean;
  /** With a locked ratio, the side that the student typed last. */
  typed: Side;
}

export const firstAnswer: Answer = {
  choice: "pixels",
  width: "",
  height: "",
  percent: "",
  locked: true,
  typed: "width",
};

const other = (side: Side): Side => (side === "width" ? "height" : "width");

/** Null while something is missing or wrong. */
export function goalOf(answer: Answer): Goal | null {
  if (typeof answer.choice === "number") {
    return { by: "percent", percent: answer.choice };
  }
  if (answer.choice === "percent") {
    const percent = parseWhole(answer.percent, percentRange);
    return percent === null ? null : { by: "percent", percent };
  }
  const width = parseWhole(answer.width, pixelRange);
  const height = parseWhole(answer.height, pixelRange);
  if (answer.locked) {
    const typed = answer.typed === "width" ? width : height;
    return typed === null ? null : { by: "pixels", [answer.typed]: typed };
  }
  return width === null || height === null
    ? null
    : { by: "pixels", width, height };
}

/** The first field that still needs a number. */
export function missingField(answer: Answer): Side | "percent" {
  if (answer.choice === "percent") return "percent";
  if (answer.locked) return answer.typed;
  return parseWhole(answer.width, pixelRange) === null ? "width" : "height";
}

export interface Plan extends Size {
  /** Larger than the original on at least one side. */
  enlarged: boolean;
  /** The proportions change, so people and circles look stretched. */
  stretched: boolean;
  /** Smaller than what was asked for, because no phone could save that. */
  capped: boolean;
}

/** Phones refuse a canvas with a longer side, even when it has few pixels. */
const longestSide = 16_384;

/** Only when it gets longer. An image that was that long can stay so. */
function withoutLongSide(size: Size, original: Size): Size {
  const most = Math.max(longestSide, original.width, original.height);
  const fit = Math.min(1, most / Math.max(size.width, size.height));
  return {
    width: Math.max(1, Math.floor(size.width * fit)),
    height: Math.max(1, Math.floor(size.height * fit)),
  };
}

export function planSize(
  goal: Goal,
  original: Size,
  /** The image is drawn even when its size stays, because its type changes. */
  redraw = false,
): Plan {
  const { width: w, height: h } = original;
  const at = (value: number) => Math.max(1, Math.round(value));
  const wanted =
    goal.by === "percent"
      ? {
          width: at((w * goal.percent) / 100),
          height: at((h * goal.percent) / 100),
        }
      : {
          width: goal.width ?? at((w * (goal.height ?? h)) / h),
          height: goal.height ?? at((h * (goal.width ?? w)) / w),
        };
  // Nothing to draw, so there is nothing that a phone could refuse.
  const same = wanted.width === w && wanted.height === h;
  const fits =
    same && !redraw
      ? wanted
      : withoutLongSide(drawable(wanted.width, wanted.height), original);
  const bothTyped =
    goal.by === "pixels" &&
    goal.width !== undefined &&
    goal.height !== undefined;
  const ratio = fits.width / fits.height / (w / h);
  return {
    ...fits,
    enlarged: fits.width > w || fits.height > h,
    // Half a pixel of rounding is not a stretch.
    stretched: bothTyped && Math.abs(ratio - 1) > 0.02,
    capped: fits.width !== wanted.width || fits.height !== wanted.height,
  };
}

/** What the two fields show. With a locked ratio, one of them is calculated. */
export function shownFields(answer: Answer, original: Size | null) {
  const { width, height, typed } = answer;
  if (!answer.locked) return { width, height };
  const value = parseWhole(answer[typed], pixelRange);
  // Straight from the ratio. A limit on the result must not change the ratio.
  const follower =
    value !== null && original
      ? String(
          Math.max(
            1,
            Math.round((value * original[other(typed)]) / original[typed]),
          ),
        )
      : "";
  return { width, height, [other(typed)]: follower };
}

/** Typing in a field. With a locked ratio, the other field follows it. */
export const type = (answer: Answer, side: Side, text: string): Answer => ({
  ...answer,
  [side]: text,
  ...(answer.locked ? { [other(side)]: "", typed: side } : {}),
});

/**
 * Turning the lock keeps the numbers that are on screen. When the calculated one
 * is more than a field may have, both get smaller, so the ratio stays.
 */
export function turnLock(answer: Answer, original: Size | null): Answer {
  if (!answer.locked) return { ...answer, locked: true, typed: "width" };
  const fields = shownFields(answer, original);
  const follower = Number(fields[other(answer.typed)]);
  if (follower > pixelRange.max) {
    const value = parseWhole(answer[answer.typed], pixelRange) ?? 1;
    fields[answer.typed] = String(
      Math.max(1, Math.round((value * pixelRange.max) / follower)),
    );
    fields[other(answer.typed)] = String(pixelRange.max);
  }
  return { ...answer, ...fields, locked: false };
}
