import { readableName } from "./file-names";
import {
  checkImage,
  type FileCheck,
  type FileProblem,
  type ImageType,
} from "./image-info";
import type { JobErrorCode } from "./job-error";

// What every image tool knows about one image.

/** Everything that can stop a tool. The page has a message for each. */
export type Problem = FileProblem | JobErrorCode;

/** The reasons for which the same file may work the next time. */
export const mayPass = (problem: Problem) =>
  ["load", "decoder", "stuck", "failed", "unreadable"].includes(problem);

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

/** An image that a tool made. */
export interface SavedImage {
  blob: Blob;
  bytes: number;
  type: ImageType;
  width: number;
  height: number;
  /** Dimensions of the original as people see it, after EXIF rotation. */
  original: { width: number; height: number };
  /** What the page promised, when a limit can make the result smaller. */
  wanted?: { width: number; height: number };
  /** Transparent parts became white, because JPG cannot keep them. */
  whitened?: boolean;
}

/** Changes that the student may not expect. */
export interface Changes {
  type?: { from: string; to: string };
  dimensions?: { now: [number, number]; before: [number, number] };
  /** Fewer pixels than the page promised, because no phone could save them. */
  capped?: { now: [number, number]; wanted: [number, number] };
  whitened?: boolean;
}

/** An image that a tool made, with what is different about it. */
export type Version = SavedImage & { changes: Changes };

export function withChanges<Image extends SavedImage>(
  from: string,
  image: Image,
): Image & { changes: Changes } {
  const { type, width, height, original, wanted, whitened } = image;
  const now: [number, number] = [width, height];
  return {
    ...image,
    changes: {
      type:
        from === type
          ? undefined
          : { from: from.toUpperCase(), to: type.toUpperCase() },
      dimensions:
        width === original.width && height === original.height
          ? undefined
          : { now, before: [original.width, original.height] },
      capped:
        wanted && width * height < wanted.width * wanted.height
          ? { now, wanted: [wanted.width, wanted.height] }
          : undefined,
      whitened,
    },
  };
}
