import { runJob } from "../shared/run-job";
import type { PagePick } from "./document";
import type {
  AssembleRequest,
  AssembleResult,
  InspectRequest,
  InspectResult,
} from "./worker";

const createWorker = () =>
  new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

/** Opens one file and tells what is in it. See runJob for how it ends. */
export const runInspect = (file: File, signal: AbortSignal) =>
  runJob<InspectRequest, InspectResult>({
    createWorker,
    request: { inspect: file },
    signal,
  });

/** Makes the new file. */
export const runAssemble = (
  files: File[],
  picks: PagePick[],
  options: { signal: AbortSignal; onProgress: (share: number) => void },
) =>
  runJob<AssembleRequest, AssembleResult>({
    createWorker,
    request: { files, picks },
    ...options,
  });
