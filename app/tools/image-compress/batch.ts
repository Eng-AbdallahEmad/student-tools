import { compressedName, readableName } from "../shared/file-names";
import {
  checkImage,
  type FileCheck,
  type ImageInfo,
} from "../shared/image-info";
import { JobError } from "../shared/job-error";
import type { ZipEntry } from "../shared/zip";
import type { Goal } from "./goal";
import {
  chosenFrom,
  fitsAlready,
  ignoresQuality,
  judge,
  mayPass,
  type Chosen,
  type Version,
} from "./image";
import { overLimit, type OverLimit } from "./limits";
import type { Problem } from "./text";

// Several images, one after another. Two open images at the same time could be
// too much for a weak phone.

export type ItemState =
  | { name: "waiting" }
  | { name: "working" }
  | { name: "done" | "missed"; version: Version }
  /**
   * under: it was already under the target, so nothing was tried.
   * noQuality: the student asked for a quality, but this image has none.
   */
  | { name: "kept"; under: boolean; noQuality?: boolean }
  | { name: "too-large"; over: OverLimit }
  | { name: "problem"; problem: Problem };

export interface BatchItem extends Chosen {
  id: number;
  state: ItemState;
}

export const batchFrom = (files: File[]): BatchItem[] =>
  files.map((file, id) => ({
    ...chosenFrom(file),
    id,
    state: { name: "waiting" },
  }));

/** The student has a usable file: a smaller one, or the original. */
export const isReady = ({ state }: BatchItem) =>
  state.name === "done" || state.name === "missed" || state.name === "kept";

/** Not finished yet, or stopped by something that may pass. */
export const canRun = ({ state }: BatchItem) =>
  state.name === "waiting" ||
  state.name === "working" ||
  (state.name === "problem" && mayPass(state.problem));

/** What the first bytes already tell. Null when nothing is wrong. */
export function problemFrom(bytes: number, check: FileCheck): ItemState | null {
  const over = overLimit(bytes, check);
  if (over) return { name: "too-large", over };
  return check.ok ? null : { name: "problem", problem: check.problem };
}

export const withState = (
  items: BatchItem[],
  id: number,
  state: ItemState,
): BatchItem[] =>
  items.map((item) => (item.id === id ? { ...item, state } : item));

/** After cancel, the image that was open is waiting again. */
export const afterCancel = (items: BatchItem[]): BatchItem[] =>
  items.map((item) =>
    item.state.name === "working"
      ? { ...item, state: { name: "waiting" } }
      : item,
  );

/** The same images for another goal. Refused images stay refused. */
export const startAgain = (items: BatchItem[]): BatchItem[] =>
  items.map((item) =>
    isReady(item) || canRun(item)
      ? { ...item, state: { name: "waiting" } }
      : item,
  );

export interface BatchProgress {
  /** From 0 to 1, over all images. */
  share: number;
  /** The image that is open now, counted from 1. */
  position: number;
  total: number;
}

export type Compress = (
  file: File,
  info: ImageInfo,
  goal: Goal,
  options: { signal: AbortSignal; onProgress: (share: number) => void },
) => Promise<Version>;

async function runItem(
  item: BatchItem,
  goal: Goal,
  compress: Compress,
  options: Parameters<Compress>[3],
): Promise<ItemState> {
  const { file, state } = item;
  // A file that could not be read may be there again.
  const check = await (state.name === "problem"
    ? checkImage(file)
    : item.check);
  const problem = problemFrom(file.size, check);
  if (problem) return problem;
  if (!check.ok) return { name: "problem", problem: check.problem };
  if (fitsAlready(file.size, goal)) return { name: "kept", under: true };
  try {
    const version = await compress(file, check.info, goal, options);
    const verdict = judge(version.bytes, file.size, goal);
    return verdict === "kept"
      ? {
          name: "kept",
          under: false,
          noQuality: ignoresQuality(goal, version),
        }
      : { name: verdict, version };
  } catch (error) {
    const code = error instanceof JobError ? error.code : "failed";
    return { name: "problem", problem: code };
  }
}

/** These would stop every other image in the same way. */
const stopsAll = (problem: Problem) =>
  problem === "unsupported" || problem === "load";

/**
 * Compresses the images that are not ready, one at a time. A problem with one
 * image does not stop the others. Returns the problem that stopped them all.
 * After an abort, nothing is reported any more.
 */
export async function runBatch({
  items,
  goal,
  signal,
  compress,
  onItem,
  onProgress,
}: {
  items: BatchItem[];
  goal: Goal;
  signal: AbortSignal;
  compress: Compress;
  onItem: (id: number, state: ItemState) => void;
  onProgress: (progress: BatchProgress) => void;
}): Promise<Problem | null> {
  const queue = items.filter(canRun);
  const ready = items.filter(isReady).length;
  const total = ready + queue.length;

  for (const [index, item] of queue.entries()) {
    const position = ready + index + 1;
    const report = (share: number) => {
      if (signal.aborted) return;
      onProgress({ share: (position - 1 + share) / total, position, total });
    };
    report(0);
    onItem(item.id, { name: "working" });
    const state = await runItem(item, goal, compress, {
      signal,
      onProgress: report,
    });
    if (signal.aborted) return null;
    if (state.name === "problem" && stopsAll(state.problem)) {
      onItem(item.id, { name: "waiting" });
      return state.problem;
    }
    onItem(item.id, state);
  }
  return null;
}

export interface BatchSummary {
  total: number;
  ready: number;
  compressed: number;
  missed: number;
  /** Originals that are in the ZIP too, so it holds every image. */
  kept: number;
  keptUnder: number;
  /** What "compress the rest" would do. */
  rest: number;
  /** Trying these again cannot help. The others with a problem are in rest. */
  refused: number;
  /** Sizes of the images that are ready. */
  before: number;
  after: number;
}

export function summaryOf(items: BatchItem[]): BatchSummary {
  const ready = items.filter(isReady);
  const count = (...names: ItemState["name"][]) =>
    items.filter(({ state }) => names.includes(state.name)).length;
  const sum = (sizes: number[]) => sizes.reduce((a, b) => a + b, 0);
  return {
    total: items.length,
    ready: ready.length,
    compressed: count("done", "missed"),
    missed: count("missed"),
    kept: count("kept"),
    keptUnder: items.filter(({ state }) => state.name === "kept" && state.under)
      .length,
    rest: items.filter(canRun).length,
    refused: items.filter((item) => !isReady(item) && !canRun(item)).length,
    before: sum(ready.map(({ shown }) => shown.bytes)),
    after: sum(
      ready.map(({ shown, state }) =>
        "version" in state ? state.version.bytes : shown.bytes,
      ),
    ),
  };
}

/** Every image that is ready, in the order in which it was chosen. */
export const zipEntries = (items: BatchItem[]): ZipEntry[] =>
  items.filter(isReady).map(({ file, state }) =>
    "version" in state
      ? {
          name: compressedName(file.name, state.version.type),
          blob: state.version.blob,
        }
      : { name: readableName(file.name), blob: file },
  );
