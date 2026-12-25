import { splitExtension } from "../../components/split-file-name";
import { problemFrom } from "../shared/batch";
import { readableName } from "../shared/file-names";
import { chosenFrom, mayPass, type Chosen } from "../shared/image-file";
import type { FileCheck, ImageInfo } from "../shared/image-info";
import type { UsableList } from "../shared/usable-list";
import type { Picture } from "./picture-worker";

// What the page knows about each chosen image.

export interface ImageItem extends Chosen {
  id: number;
  /** Quarter turns to the right. Never goes back to 0, so it turns onwards. */
  turns: number;
  /** Known as soon as the first bytes are read. */
  info?: ImageInfo;
  /** Known once the row was near the screen. */
  picture?: Picture;
  /** Why it cannot be used. */
  problem?: NonNullable<ReturnType<typeof problemFrom>>;
}

export type ImageList = UsableList<ImageItem>;

export const itemFrom = (file: File, id: number): ImageItem => ({
  ...chosenFrom(file),
  id,
  turns: 0,
});

/** What the first bytes say, as a change to the item. */
export function foundIn(
  { file }: ImageItem,
  check: FileCheck,
): Partial<ImageItem> {
  const problem = problemFrom(file.size, check) ?? undefined;
  return check.ok ? { info: check.info, problem } : { problem };
}

/** Trying the same image again can help. */
export const canTryAgain = ({ problem }: ImageItem) =>
  problem?.name === "problem" && mayPass(problem.problem);

/** The places of the images in the order of their names, as people count. */
export function placesByName(items: ImageItem[]): number[] {
  const { compare } = new Intl.Collator(["ar", "en"], { numeric: true });
  return items
    .map(({ shown }, place) => ({ name: shown.name, place }))
    .sort((a, b) => compare(a.name, b.name))
    .map(({ place }) => place);
}

/** "واجب_1.jpg" becomes "واجب_1.pdf". */
export const pdfName = (original: string) =>
  `${splitExtension(readableName(original)).stem}.pdf`;
