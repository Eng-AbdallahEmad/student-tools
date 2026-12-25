import { JobError } from "./job-error";
import type { JobMessage } from "./serve-job";

/** Longer than one step takes on a slow phone, shorter than anyone waits. */
const patience = 60_000;

/**
 * Runs one job in its own worker and always ends: with a result, or with a
 * JobError. Aborting ends the worker at once, whatever it is doing, and rejects
 * with the reason of the signal.
 */
export function runJob<Request, Result>({
  createWorker,
  request,
  signal,
  onProgress,
}: {
  createWorker: () => Worker;
  request: Request;
  signal?: AbortSignal;
  onProgress?: (share: number) => void;
}): Promise<Result> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason as Error);
      return;
    }

    let worker: Worker;
    try {
      worker = createWorker();
    } catch {
      reject(new JobError("unsupported"));
      return;
    }

    let ready = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const end = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      worker.terminate();
    };
    const fail = (error: Error) => {
      end();
      reject(error);
    };
    const abort = () => fail(signal?.reason as Error);
    // A worker can die without a word, for example when memory runs out.
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(
        () => fail(new JobError(ready ? "stuck" : "load")),
        patience,
      );
    };

    signal?.addEventListener("abort", abort);
    worker.addEventListener("error", (event) => {
      event.preventDefault();
      fail(new JobError(ready ? "failed" : "load"));
    });
    worker.addEventListener("messageerror", () => fail(new JobError("failed")));
    worker.addEventListener(
      "message",
      ({ data }: MessageEvent<JobMessage<Result>>) => {
        wait();
        switch (data.type) {
          case "ready":
            ready = true;
            worker.postMessage(request);
            break;
          case "progress":
            onProgress?.(data.share);
            break;
          case "done":
            end();
            resolve(data.result);
            break;
          case "failed":
            fail(new JobError(data.code));
        }
      },
    );
    wait();
  });
}
