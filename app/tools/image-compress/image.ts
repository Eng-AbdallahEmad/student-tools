import { readableName } from "../shared/file-names";
import {
  checkImage,
  type FileCheck,
  type ImageType,
} from "../shared/image-info";
import type { Compressed } from "./engine";
import type { Goal } from "./goal";
import type { Problem } from "./text";

// What the tool knows about one image, the same for one image and for several.

/** A chosen file, and what its first bytes say about it. */
export interface Chosen {
  file: File;
  shown: { name: string; bytes: number };
  check: Promise<FileCheck>;
}

export const chosenFrom = (file: File): Chosen => ({
  file,
  shown: { name: readableName(file.name), bytes: file.size },
  check: checkImage(file),
});

/** Changes that the student did not ask for by name. */
export interface Changes {
  type?: { from: string; to: string };
  dimensions?: { now: [number, number]; before: [number, number] };
}

/** A smaller copy, with what else is different about it. */
export type Version = Compressed & { changes: Changes };

export function withChanges(from: ImageType, compressed: Compressed): Version {
  const { type, width, height, original } = compressed;
  return {
    ...compressed,
    changes: {
      type:
        from === type
          ? undefined
          : { from: from.toUpperCase(), to: type.toUpperCase() },
      dimensions:
        width === original.width
          ? undefined
          : { now: [width, height], before: [original.width, original.height] },
    },
  };
}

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

/** The reasons for which the same file may work the next time. */
export const mayPass = (problem: Problem) =>
  ["load", "stuck", "failed", "unreadable"].includes(problem);
