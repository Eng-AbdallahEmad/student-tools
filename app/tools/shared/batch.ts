import { readableName } from "./file-names";
import {
  chosenFrom,
  mayPass,
  type Chosen,
  type Problem,
  type Version,
} from "./image-file";
import { checkImage, type FileCheck, type ImageInfo } from "./image-info";
import { JobError } from "./job-error";
import { overLimit, type OverLimit } from "./limits";
import type { ZipEntry } from "./zip";

// Several images, one after another. Two open images at the same time could be
// too much for a weak phone. Each tool says what "done" means for it.

type Unfinished =
  | { name: "waiting" }
  | { name: "working" }
  | { name: "too-large"; over: OverLimit }
  | { name: "problem"; problem: Problem };

/** The student has a usable file: a new version, or the original as it is. */
export type Finished =
  { name: "done" | "missed"; version: Version } | { name: "kept" };

export type ItemState<Done extends Finished = Finished> = Unfinished | Done;

export interface BatchItem<Done extends Finished = Finished> extends Chosen {
  id: number;
  state: ItemState<Done>;
  /** Known as soon as the first bytes are read. */
  info?: ImageInfo;
}

export const batchFrom = <Done extends Finished>(
  files: File[],
  check?: (file: Blob) => Promise<FileCheck>,
): BatchItem<Done>[] =>
  files.map((file, id) => ({
    ...chosenFrom(file, check),
    id,
    state: { name: "waiting" },
  }));

export const isReady = ({ state }: BatchItem) =>
  state.name === "done" || state.name === "missed" || state.name === "kept";

/** Not finished yet, or stopped by something that may pass. */
export const canRun = ({ state }: BatchItem) =>
  state.name === "waiting" ||
  state.name === "working" ||
  (state.name === "problem" && mayPass(state.problem));

/** What the first bytes already tell. Null when nothing is wrong. */
export function problemFrom(
  bytes: number,
  check: FileCheck,
): Extract<Unfinished, { name: "too-large" | "problem" }> | null {
  const over = overLimit(bytes, check);
  if (over) return { name: "too-large", over };
  return check.ok ? null : { name: "problem", problem: check.problem };
}

export const withState = <Done extends Finished>(
  items: BatchItem<Done>[],
  id: number,
  state: ItemState<Done>,
): BatchItem<Done>[] =>
  items.map((item) => (item.id === id ? { ...item, state } : item));

/** After cancel, the image that was open is waiting again. */
export const afterCancel = <Done extends Finished>(
  items: BatchItem<Done>[],
): BatchItem<Done>[] =>
  items.map((item) =>
    item.state.name === "working"
      ? { ...item, state: { name: "waiting" } }
      : item,
  );

/** The same images for another goal. Refused images stay refused. */
export const startAgain = <Done extends Finished>(
  items: BatchItem<Done>[],
): BatchItem<Done>[] =>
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

/** What a tool does with one image that passed the checks. */
export type Work<Goal, Done extends Finished> = (
  chosen: Chosen,
  info: ImageInfo,
  goal: Goal,
  options: { signal: AbortSignal; onProgress: (share: number) => void },
) => Promise<Done>;

async function runItem<Goal, Done extends Finished>(
  item: BatchItem<Done>,
  goal: Goal,
  work: Work<Goal, Done>,
  options: Parameters<Work<Goal, Done>>[3],
  recheck: (file: Blob) => Promise<FileCheck>,
): Promise<ItemState<Done>> {
  const { file, state } = item;
  // A file that could not be read may be there again.
  const check = await (state.name === "problem" ? recheck(file) : item.check);
  const problem = problemFrom(file.size, check);
  if (problem) return problem;
  if (!check.ok) return { name: "problem", problem: check.problem };
  try {
    return await work(item, check.info, goal, options);
  } catch (error) {
    const code = error instanceof JobError ? error.code : "failed";
    return { name: "problem", problem: code };
  }
}

/** These would stop every other image in the same way. */
const stopsAll = (problem: Problem) =>
  problem === "unsupported" || problem === "load";

/**
 * Works on the images that are not ready, one at a time. A problem with one
 * image does not stop the others. Returns the problem that stopped them all.
 * After an abort, nothing is reported any more.
 */
export async function runBatch<Goal, Done extends Finished>({
  items,
  goal,
  signal,
  work,
  check = checkImage,
  onItem,
  onProgress,
}: {
  items: BatchItem<Done>[];
  goal: Goal;
  signal: AbortSignal;
  work: Work<Goal, Done>;
  check?: (file: Blob) => Promise<FileCheck>;
  onItem: (id: number, state: ItemState<Done>) => void;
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
    const options = { signal, onProgress: report };
    const state = await runItem(item, goal, work, options, check);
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
  /** Ready with a new version, not with the original. */
  made: number;
  /** Originals that are in the ZIP too, so it holds every image. */
  kept: number;
  /** What "do the rest" would do. */
  rest: number;
  /** Trying these again cannot help. The others with a problem are in rest. */
  refused: number;
  /** Sizes of the images that are ready. */
  before: number;
  after: number;
}

export function summaryOf(items: BatchItem[]): BatchSummary {
  const ready = items.filter(isReady);
  const sum = (sizes: number[]) => sizes.reduce((a, b) => a + b, 0);
  const kept = items.filter(({ state }) => state.name === "kept").length;
  return {
    total: items.length,
    ready: ready.length,
    made: ready.length - kept,
    kept,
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

/** The name of a new version, from the name of the original. */
export type NameOf = (original: string, version: Version) => string;

/** Every image that is ready, in the order in which it was chosen. */
export const zipEntries = (items: BatchItem[], nameOf: NameOf): ZipEntry[] =>
  items
    .filter(isReady)
    .map(({ file, state }) =>
      "version" in state
        ? { name: nameOf(file.name, state.version), blob: state.version.blob }
        : { name: readableName(file.name), blob: file },
    );
