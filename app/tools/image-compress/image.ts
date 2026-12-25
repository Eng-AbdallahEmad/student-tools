import type { ImageType } from "../shared/image-info";
import type { Goal } from "./goal";

/** An image that is already under the target is never touched. */
export const fitsAlready = (bytes: number, goal: Goal) =>
  goal.by === "size" && bytes < goal.bytes;

/** kept: the new version is not smaller, so the original is the result. */
export function judge(
  newBytes: number,
  originalBytes: number,
  goal: Goal,
): "done" | "missed" | "kept" {
  if (newBytes >= originalBytes) return "kept";
  return goal.by === "size" && newBytes >= goal.bytes ? "missed" : "done";
}

/**
 * A transparent image stays a PNG, and PNG has no quality. The page must not
 * say that it used the quality that the student asked for.
 */
export const ignoresQuality = (goal: Goal, { type }: { type: ImageType }) =>
  goal.by === "quality" && type === "png";
