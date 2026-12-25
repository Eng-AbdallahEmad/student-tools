import { beforeEach, expect, test, vi } from "vitest";

import type { JobErrorCode } from "./job-error";
import type { JobMessage } from "./serve-job";

/** A worker that answers every request with these messages. */
function workerThat(...answers: JobMessage<string>[]) {
  const requests: unknown[] = [];
  class FakeWorker extends EventTarget {
    constructor() {
      super();
      queueMicrotask(() => this.say({ type: "ready" }));
    }
    say(data: JobMessage<string>) {
      this.dispatchEvent(new MessageEvent("message", { data }));
    }
    postMessage(request: unknown) {
      requests.push(request);
      answers.forEach((answer) => this.say(answer));
    }
    terminate() {}
  }
  const createWorker = () => new FakeWorker() as unknown as Worker;
  return { createWorker, requests };
}
const failed = (code: JobErrorCode) => workerThat({ type: "failed", code });

let run: (worker: ReturnType<typeof workerThat>) => Promise<string>;
beforeEach(async () => {
  vi.resetModules();
  const { runImageJob } = await import("./run-image-job");
  run = ({ createWorker }) =>
    runImageJob<object, string>({ createWorker, request: { file: "a" } });
});

test("the browser is checked until one image got past the check", async () => {
  const lost = failed("load");
  await expect(run(lost)).rejects.toMatchObject({ code: "load" });
  const first = workerThat({ type: "done", result: "small" });
  await run(first);
  const second = workerThat({ type: "done", result: "small" });
  await run(second);

  expect(first.requests).toEqual([{ file: "a", checkSupport: true }]);
  expect(second.requests).toEqual([{ file: "a", checkSupport: false }]);
});

test("a missing feature is reported at the start", async () => {
  await expect(run(failed("unsupported"))).rejects.toMatchObject({
    code: "unsupported",
  });
});

test.each(["damaged", "failed", "stuck", "unreadable"] as const)(
  "after one image was %s, no other image can blame the browser",
  async (code) => {
    await expect(run(failed(code))).rejects.toMatchObject({ code });
    await expect(run(failed("unsupported"))).rejects.toMatchObject({
      code: "failed",
    });
  },
);
