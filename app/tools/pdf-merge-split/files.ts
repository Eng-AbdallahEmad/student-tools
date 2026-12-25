import { splitExtension } from "../../components/split-file-name";
import type { Locale } from "../../i18n/locales";
import { readableName } from "../shared/file-names";
import type { JobErrorCode } from "../shared/job-error";
import { undo as undoLast, type Undoable } from "../shared/order";
import type { Losses, PagePick, PdfInfo, PdfProblem } from "./document";
import { pdfLimits } from "./limits";

// What the page knows about the chosen files. No React and no pdf-lib here:
// the page itself never opens a PDF file.

/** Everything that can stop this tool. The page has a message for each. */
export type Problem = PdfProblem | JobErrorCode | "too-large";

/** The reasons for which the same file may work the next time. */
export const mayPass = (problem: Problem) =>
  ["load", "stuck", "failed", "unreadable"].includes(problem);

export interface PdfFile {
  id: number;
  file: File;
  shown: { name: string; bytes: number };
  /** Known once the file has been opened. */
  info?: PdfInfo;
  problem?: Problem;
}

/** The files to merge, in their order, and those that cannot be used. */
export interface FileList {
  list: Undoable<PdfFile>;
  refused: PdfFile[];
}

export const noFiles: FileList = {
  list: { items: [], removed: [] },
  refused: [],
};

export const fileFrom = (file: File, id: number): PdfFile => ({
  id,
  file,
  shown: { name: readableName(file.name), bytes: file.size },
  // Too much to even read it into memory.
  problem: file.size > pdfLimits.bytes ? "too-large" : undefined,
});

/** Moves every file with a problem out of the list that gets merged. */
function sorted({ list, refused }: FileList): FileList {
  const bad = list.items.filter(({ problem }) => problem);
  if (bad.length === 0) return { list, refused };
  return {
    list: { ...list, items: list.items.filter(({ problem }) => !problem) },
    refused: [...refused, ...bad],
  };
}

export const addFiles = (
  { list, refused }: FileList,
  files: PdfFile[],
): FileList =>
  sorted({ list: { ...list, items: [...list.items, ...files] }, refused });

/** What a file turned out to be. It may have been removed in the meantime. */
export function learn(
  { list, refused }: FileList,
  id: number,
  found: Pick<PdfFile, "info" | "problem">,
): FileList {
  const known = (file: PdfFile) =>
    file.id === id ? { ...file, ...found } : file;
  return sorted({
    list: {
      items: list.items.map(known),
      removed: list.removed.map((removal) => ({
        ...removal,
        out: removal.out.map(({ item, index }) => ({
          item: known(item),
          index,
        })),
      })),
    },
    refused,
  });
}

export const undoFile = ({ list, refused }: FileList): FileList =>
  sorted({ list: undoLast(list), refused });

/** Takes a refused file away, or back into the list for another try. */
export function dropRefused(
  { list, refused }: FileList,
  id: number,
  tryAgain = false,
): FileList {
  const left = refused.filter((file) => file.id !== id);
  const again = tryAgain ? refused.filter((file) => file.id === id) : [];
  return {
    list: {
      ...list,
      items: [
        ...list.items,
        ...again.map((file) => ({ ...file, problem: undefined })),
      ],
    },
    refused: left,
  };
}

export const isChecking = (files: PdfFile[]) =>
  files.some(({ info, problem }) => !info && !problem);

export const pagesIn = (files: PdfFile[]) =>
  files.reduce((sum, { info }) => sum + (info?.pages.length ?? 0), 0);

export const bytesIn = (files: PdfFile[]) =>
  files.reduce((sum, { shown }) => sum + shown.bytes, 0);

/** The limit that the files are over together. */
export function overLimit(files: PdfFile[]): "bytes" | "pages" | null {
  if (bytesIn(files) > pdfLimits.bytes) return "bytes";
  return pagesIn(files) > pdfLimits.pages ? "pages" : null;
}

/** For each thing that gets lost, the places of the files that have it. */
export type LossPlaces = Record<keyof Losses, number[]>;

export function lossesIn(files: PdfFile[]): LossPlaces {
  const having = (what: keyof Losses) =>
    files.flatMap(({ info }, index) => (info?.loses[what] ? [index + 1] : []));
  return {
    signature: having("signature"),
    form: having("form"),
    bookmarks: having("bookmarks"),
  };
}

/** Every page of every file, as it is. */
export const wholeFiles = (files: PdfFile[]): PagePick[] =>
  files.flatMap(({ info }, file) =>
    (info?.pages ?? []).map((_, page) => ({ file, page, turns: 0 })),
  );

/** Where the pages of each file are in the new file, counted from 1. */
export function contentsOf(files: PdfFile[], picks: PagePick[]) {
  const places = new Map<number, number[]>();
  picks.forEach(({ file }, index) => {
    places.set(file, [...(places.get(file) ?? []), index + 1]);
  });
  return [...places].map(([file, pages]) => ({
    id: files[file].id,
    name: files[file].shown.name,
    pages,
  }));
}

const words = {
  merged: { ar: "_مدمج", other: "-merged" },
  pages: { ar: "_صفحات", other: "-pages" },
};

/**
 * "محاضرة.pdf" becomes "محاضرة_مدمج.pdf". An English word at the end of an
 * Arabic name would jump to its other side.
 */
export function newName(
  original: string,
  word: keyof typeof words,
  locale: Locale,
): string {
  const { stem } = splitExtension(readableName(original));
  const arabic = locale === "ar" && /\p{Script=Arabic}/u.test(stem);
  return `${stem}${words[word][arabic ? "ar" : "other"]}.pdf`;
}
