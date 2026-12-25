import { runImageJob } from "../shared/run-image-job";
import type { CompressRequest, CompressResult } from "./worker";

/** Compresses one image in its own worker. See runJob for how it ends. */
export function runCompress(
  request: CompressRequest,
  options: { signal?: AbortSignal; onProgress?: (share: number) => void } = {},
): Promise<CompressResult> {
  return runImageJob<CompressRequest, CompressResult>({
    createWorker: () =>
      new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
    request,
    ...options,
  });
}
