import { JobError } from "./job-error";
import { runJob } from "./run-job";
import type { ImageRequest } from "./serve-image-job";

/** One image got past the check, so this browser has what the tools need. */
let supported = false;

/**
 * runJob for tools that open and save images. The first job also checks the
 * browser. A later job can fail in the same way when memory is low, and then it
 * is a problem with that image, not with the browser.
 */
export async function runImageJob<Request, Result>({
  request,
  onProgress,
  ...options
}: {
  createWorker: () => Worker;
  request: Request;
  signal?: AbortSignal;
  onProgress?: (share: number) => void;
}): Promise<Result> {
  try {
    const result = await runJob<ImageRequest<Request>, Result>({
      ...options,
      request: { ...request, checkSupport: !supported },
      onProgress: (share) => {
        supported = true;
        onProgress?.(share);
      },
    });
    supported = true;
    return result;
  } catch (error) {
    if (!(error instanceof JobError)) throw error;
    if (error.code === "unsupported" && supported) throw new JobError("failed");
    if (error.code !== "unsupported" && error.code !== "load") supported = true;
    throw error;
  }
}
