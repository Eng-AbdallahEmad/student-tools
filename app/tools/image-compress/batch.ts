import {
  runBatch as runAnyBatch,
  summaryOf as anySummaryOf,
  zipEntries as anyZipEntries,
  type BatchItem as AnyBatchItem,
  type BatchSummary as AnyBatchSummary,
  type ItemState as AnyItemState,
  type Work,
} from "../shared/batch";
import { compressedName } from "../shared/file-names";
import type { Version } from "../shared/image-file";
import type { ImageInfo } from "../shared/image-info";
import type { Goal } from "./goal";
import { fitsAlready, ignoresQuality, judge } from "./image";

// Compressing several images. The order of the work, cancel and problems are
// the same for every tool, in shared/batch.ts.

export { afterCancel, batchFrom, withState } from "../shared/batch";
export type { BatchProgress } from "../shared/batch";

export type CompressDone =
  /** missed: smaller, but not under the target. */
  | { name: "done" | "missed"; version: Version }
  /**
   * under: it was already under the target, so nothing was tried.
   * noQuality: the student asked for a quality, but this image has none.
   */
  | { name: "kept"; under: boolean; noQuality?: boolean };

export type ItemState = AnyItemState<CompressDone>;
export type BatchItem = AnyBatchItem<CompressDone>;

export type Compress = (
  file: File,
  info: ImageInfo,
  goal: Goal,
  options: { signal: AbortSignal; onProgress: (share: number) => void },
) => Promise<Version>;

/** Compresses one image of a batch, and says what the result is worth. */
export const workWith =
  (compress: Compress): Work<Goal, CompressDone> =>
  async ({ file }, info, goal, options) => {
    if (fitsAlready(file.size, goal, info))
      return { name: "kept", under: true };
    const version = await compress(file, info, goal, options);
    const verdict = judge(version.bytes, file.size, goal, info);
    return verdict === "kept"
      ? {
          name: "kept",
          under: false,
          noQuality: ignoresQuality(goal, version),
        }
      : { name: verdict, version };
  };

export const runBatch = ({
  compress,
  ...options
}: Omit<Parameters<typeof runAnyBatch<Goal, CompressDone>>[0], "work"> & {
  compress: Compress;
}) => runAnyBatch({ ...options, work: workWith(compress) });

export interface BatchSummary extends Omit<AnyBatchSummary, "made"> {
  compressed: number;
  missed: number;
  keptUnder: number;
}

export function summaryOf(items: BatchItem[]): BatchSummary {
  const { made, ...summary } = anySummaryOf(items);
  return {
    ...summary,
    compressed: made,
    missed: items.filter(({ state }) => state.name === "missed").length,
    keptUnder: items.filter(({ state }) => state.name === "kept" && state.under)
      .length,
  };
}

export const nameOf = (original: string, { type }: Pick<Version, "type">) =>
  compressedName(original, type);

export const zipEntries = (items: BatchItem[]) => anyZipEntries(items, nameOf);
