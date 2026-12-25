import { requireSupport } from "./image-canvas";
import { serveJob } from "./serve-job";

export type ImageRequest<Request> = Request & { checkSupport: boolean };

/** The worker's side of runImageJob. */
export function serveImageJob<Request, Result>(
  work: (
    request: Request,
    onProgress: (share: number) => void,
  ) => Promise<Result>,
) {
  serveJob<ImageRequest<Request>, Result>(async (request, onProgress) => {
    if (request.checkSupport) requireSupport();
    return work(request, onProgress);
  });
}
