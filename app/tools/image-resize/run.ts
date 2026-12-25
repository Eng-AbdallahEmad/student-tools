import { runImageJob } from "../shared/run-image-job";
import type { resizeImage } from "./engine";

/** Resizes one image in its own worker. See runJob for how it ends. */
export const runResize = (
  request: Parameters<typeof resizeImage>[0],
  options: { signal: AbortSignal; onProgress: (share: number) => void },
) =>
  runImageJob<typeof request, Awaited<ReturnType<typeof resizeImage>>>({
    createWorker: () =>
      new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
    request,
    ...options,
  });
