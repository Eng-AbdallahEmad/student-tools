import { JobError, type JobErrorCode } from "./job-error";

export type JobMessage<Result> =
  | { type: "ready" }
  | { type: "progress"; share: number }
  | { type: "done"; result: Result }
  | { type: "failed"; code: JobErrorCode };

/** The worker's side of runJob: one request, some progress, one answer. */
export function serveJob<Request, Result>(
  work: (
    request: Request,
    onProgress: (share: number) => void,
  ) => Promise<Result>,
) {
  const send = (message: JobMessage<Result>) => self.postMessage(message);

  self.addEventListener("message", (event: MessageEvent<Request>) => {
    work(event.data, (share) => send({ type: "progress", share })).then(
      (result) => send({ type: "done", result }),
      (error: unknown) =>
        send({
          type: "failed",
          code: error instanceof JobError ? error.code : "failed",
        }),
    );
  });
  send({ type: "ready" });
}
