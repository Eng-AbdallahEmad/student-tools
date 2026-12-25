import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { runJob } from "./run-job";
import type { JobMessage } from "./serve-job";

class FakeWorker extends EventTarget {
  terminated = false;
  requests: unknown[] = [];
  terminate() {
    this.terminated = true;
  }
  postMessage(request: unknown) {
    this.requests.push(request);
  }
  say(data: JobMessage<string>) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

function start(signal?: AbortSignal) {
  const worker = new FakeWorker();
  const progress: number[] = [];
  const job = runJob<string, string>({
    createWorker: () => worker as unknown as Worker,
    request: "photo",
    signal,
    onProgress: (share) => progress.push(share),
  });
  job.catch(() => {}); // Each test looks at the result itself.
  return { worker, job, progress };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("asks only when the worker is ready, and ends the worker", async () => {
  const { worker, job, progress } = start();
  expect(worker.requests).toEqual([]);
  worker.say({ type: "ready" });
  expect(worker.requests).toEqual(["photo"]);
  worker.say({ type: "progress", share: 0.5 });
  worker.say({ type: "done", result: "small photo" });

  await expect(job).resolves.toBe("small photo");
  expect(progress).toEqual([0.5]);
  expect(worker.terminated).toBe(true);
});

test("cancel ends the worker at once, in the middle of its work", async () => {
  const controller = new AbortController();
  const { worker, job } = start(controller.signal);
  worker.say({ type: "ready" });
  controller.abort();

  expect(worker.terminated).toBe(true);
  await expect(job).rejects.toMatchObject({ name: "AbortError" });
});

describe("a job always ends", () => {
  test("when the worker reports a problem", async () => {
    const { worker, job } = start();
    worker.say({ type: "ready" });
    worker.say({ type: "failed", code: "damaged" });
    await expect(job).rejects.toMatchObject({ code: "damaged" });
    expect(worker.terminated).toBe(true);
  });

  test("when the worker never loads", async () => {
    const { worker, job } = start();
    worker.dispatchEvent(new Event("error"));
    await expect(job).rejects.toMatchObject({ code: "load" });
  });

  test("when the worker goes silent", async () => {
    const { worker, job } = start();
    worker.say({ type: "ready" });
    vi.advanceTimersByTime(59_000);
    worker.say({ type: "progress", share: 0.2 });
    vi.advanceTimersByTime(59_000);
    expect(worker.terminated).toBe(false);
    vi.advanceTimersByTime(2000);
    await expect(job).rejects.toMatchObject({ code: "stuck" });
    expect(worker.terminated).toBe(true);
  });

  test("when the browser cannot create a worker", async () => {
    const job = runJob({
      createWorker: () => {
        throw new TypeError("no workers here");
      },
      request: null,
    });
    await expect(job).rejects.toMatchObject({ code: "unsupported" });
  });
});
