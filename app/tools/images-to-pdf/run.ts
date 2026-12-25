import { runImageJob } from "../shared/run-image-job";
import { runJob } from "../shared/run-job";
import type { ImagePage } from "./document";
import type { Picture, PictureRequest } from "./picture-worker";

export const runPicture = (request: PictureRequest, signal: AbortSignal) =>
  runImageJob<PictureRequest, Picture>({
    createWorker: () =>
      new Worker(new URL("./picture-worker.ts", import.meta.url), {
        type: "module",
      }),
    request,
    signal,
  });

export const runWrite = (
  pages: ImagePage[],
  options: { signal: AbortSignal; onProgress: (share: number) => void },
) =>
  runJob<ImagePage[], Blob>({
    createWorker: () =>
      new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
    request: pages,
    ...options,
  });
