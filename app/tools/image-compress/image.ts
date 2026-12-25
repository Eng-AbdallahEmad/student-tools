import type { ImageInfo, ImageType } from "../shared/image-info";
import type { Goal } from "./goal";

/**
 * An image that is already under the target is never touched. A HEIC photo is,
 * because many places refuse it, whatever its size.
 */
export const fitsAlready = (bytes: number, goal: Goal, info?: ImageInfo) =>
  goal.by === "size" && bytes < goal.bytes && !info?.heic;

/**
 * kept: the new version is not smaller, so the original is the result. That is
 * never so for HEIC: the JPG is what the student needs, even when it is larger.
 */
export function judge(
  newBytes: number,
  originalBytes: number,
  goal: Goal,
  info?: ImageInfo,
): "done" | "missed" | "kept" {
  if (newBytes >= originalBytes && !info?.heic) return "kept";
  return goal.by === "size" && newBytes >= goal.bytes ? "missed" : "done";
}

/**
 * A transparent image stays a PNG, and PNG has no quality. The page must not
 * say that it used the quality that the student asked for.
 */
export const ignoresQuality = (goal: Goal, { type }: { type: ImageType }) =>
  goal.by === "quality" && type === "png";
