import type { SavedImage } from "../shared/image-file";
import { runImageJob } from "../shared/run-image-job";
import type { CropRequest } from "./engine";

/** Opens or crops one image in its own worker. See runJob for how it ends. */
export const runCrop = (
  request: CropRequest,
  options: { signal: AbortSignal; onProgress?: (share: number) => void },
) =>
  runImageJob<CropRequest, SavedImage>({
    createWorker: () =>
      new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
    request,
    ...options,
  });
