import { expect, test } from "vitest";

import { JobError } from "../shared/job-error";
import {
  afterCancel,
  batchFrom,
  runBatch,
  summaryOf,
  withState,
  zipEntries,
  type BatchItem,
  type BatchProgress,
  type Compress,
} from "./batch";
import type { Goal } from "./goal";
import { maxInputBytes } from "../shared/limits";

const goal: Goal = { by: "size", bytes: 500 };

/** A PNG header is enough for the check, and the rest is only size. */
function png(name: string, bytes: number, { width = 100, height = 100 } = {}) {
  const data = new Uint8Array(Math.max(bytes, 64));
  data.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  data.set([0x49, 0x48, 0x44, 0x52], 12);
  const view = new DataView(data.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  data.set([8, 2], 24);
  data.set([0x49, 0x44, 0x41, 0x54], 37); // The pixels start.
  return new File([data], name);
}

const compressTo =
  (bytes: number): Compress =>
  () =>
    Promise.resolve({
      bytes,
      type: "jpg",
      width: 100,
      height: 100,
      original: { width: 100, height: 100 },
      blob: new Blob([new Uint8Array(bytes)]),
      changes: {},
    });

/** Runs a batch as the page does, and returns what the page would show. */
async function run(
  items: BatchItem[],
  compress: Compress,
  { signal = new AbortController().signal, target = goal } = {},
) {
  const progress: BatchProgress[] = [];
  let now = items;
  const stopped = await runBatch({
    items,
    goal: target,
    signal,
    compress,
    onItem: (id, state) => (now = withState(now, id, state)),
    onProgress: (next) => progress.push(next),
  });
  return {
    items: now,
    names: now.map(({ state }) => state.name),
    progress,
    stopped,
  };
}

test("images are compressed one at a time, in order", async () => {
  let open = 0;
  let most = 0;
  const order: string[] = [];
  const compress: Compress = async (file, info, target, options) => {
    open += 1;
    most = Math.max(most, open);
    order.push(file.name);
    options.onProgress(0.5);
    await new Promise((resolve) => setTimeout(resolve, 1));
    open -= 1;
    return compressTo(400)(file, info, target, options);
  };
  const files = ["a.png", "b.png", "c.png"].map((name) => png(name, 1000));
  const { names, progress } = await run(batchFrom(files), compress);

  expect(names).toEqual(["done", "done", "done"]);
  expect(order).toEqual(["a.png", "b.png", "c.png"]);
  expect(most).toBe(1);
  expect(progress.map(({ position }) => position)).toEqual([1, 1, 2, 2, 3, 3]);
  const shares = progress.map(({ share }) => share);
  expect(shares).toEqual([...shares].sort((a, b) => a - b));
  expect(shares.at(-1)).toBeCloseTo(2.5 / 3);
});

test("each image gets its own result", async () => {
  const files = [
    png("done.png", 1000),
    png("small.png", 300),
    new File(["not an image"], "text.jpg"),
    png("huge.png", 1000, { width: 6126, height: 4000 }),
    png("missed.png", 5000),
    png("same.png", 600),
  ];
  const compress: Compress = (file, ...rest) =>
    compressTo(file.name === "done.png" ? 400 : 700)(file, ...rest);
  const { items, names } = await run(batchFrom(files), compress);

  expect(names).toEqual([
    "done",
    "kept",
    "problem",
    "too-large",
    "missed",
    "kept",
  ]);
  expect(summaryOf(items)).toEqual({
    total: 6,
    ready: 4,
    compressed: 2,
    missed: 1,
    kept: 2,
    keptUnder: 1,
    rest: 0,
    refused: 2,
    before: 1000 + 300 + 5000 + 600,
    after: 400 + 300 + 700 + 600,
  });
  // The ZIP has every usable image. Originals keep their own names.
  expect(zipEntries(items).map(({ name }) => name)).toEqual([
    "done-compressed.jpg",
    "small.png",
    "missed-compressed.jpg",
    "same.png",
  ]);
});

test("a file over the size limit is never opened", async () => {
  const file = png("a.png", 64);
  Object.defineProperty(file, "size", { value: maxInputBytes + 1 });
  const { names } = await run(batchFrom([file]), () => {
    throw new Error("opened");
  });
  expect(names).toEqual(["too-large"]);
});

test("one problem does not stop the others, and can be tried again", async () => {
  let broken = true;
  const compress: Compress = (file, ...rest) =>
    broken && file.name === "b.png"
      ? Promise.reject(new JobError("stuck"))
      : compressTo(400)(file, ...rest);
  const files = ["a.png", "b.png", "c.png"].map((name) => png(name, 1000));
  const first = await run(batchFrom(files), compress);
  expect(first.names).toEqual(["done", "problem", "done"]);
  expect(summaryOf(first.items)).toMatchObject({ rest: 1, refused: 0 });

  broken = false;
  const second = await run(first.items, compress);
  expect(second.names).toEqual(["done", "done", "done"]);
  expect(second.progress[0]).toEqual({ share: 2 / 3, position: 3, total: 3 });
  expect(second.items[0]).toBe(first.items[0]);
});

test("a missing HEIC decoder is a problem of that image, not of the batch", async () => {
  const files = ["a.png", "b.png", "c.png"].map((name) => png(name, 1000));
  const compress: Compress = (file, ...rest) =>
    file.name === "a.png"
      ? Promise.reject(new JobError("decoder"))
      : compressTo(400)(file, ...rest);
  const { items, names, stopped } = await run(batchFrom(files), compress);
  expect(stopped).toBeNull();
  expect(names).toEqual(["problem", "done", "done"]);
  // It may arrive the next time.
  expect(summaryOf(items)).toMatchObject({ rest: 1, refused: 0 });
});

test.each(["unsupported", "load"] as const)(
  "%s stops the batch at once, because it would stop every image",
  async (code) => {
    let calls = 0;
    const files = ["a.png", "b.png", "c.png"].map((name) => png(name, 1000));
    const { names, stopped } = await run(batchFrom(files), (...args) => {
      calls += 1;
      return calls === 2
        ? Promise.reject(new JobError(code))
        : compressTo(400)(...args);
    });
    expect(stopped).toBe(code);
    expect(calls).toBe(2);
    expect(names).toEqual(["done", "waiting", "waiting"]);
  },
);

test("cancel keeps what is ready, and ignores a late answer", async () => {
  const controller = new AbortController();
  const files = ["a.png", "b.png", "c.png"].map((name) => png(name, 1000));
  const { items } = await run(
    batchFrom(files),
    (file, ...rest) => {
      if (file.name === "b.png") controller.abort();
      return compressTo(400)(file, ...rest);
    },
    { signal: controller.signal },
  );
  const after = afterCancel(items);
  expect(after.map(({ state }) => state.name)).toEqual([
    "done",
    "waiting",
    "waiting",
  ]);
  expect(zipEntries(after)).toHaveLength(1);
});
