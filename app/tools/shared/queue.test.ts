import { expect, test } from "vitest";

import { createQueue } from "./queue";

const pause = () => new Promise((resolve) => setTimeout(resolve, 1));

test("one thing at a time, in order, and a failure stops nothing", async () => {
  const queue = createQueue();
  const { signal } = new AbortController();
  const seen: string[] = [];
  const job = (name: string) => async () => {
    seen.push(`${name} starts`);
    await pause();
    seen.push(`${name} ends`);
    if (name === "b") throw new Error("b");
    return name;
  };
  const results = await Promise.allSettled(
    ["a", "b", "c"].map((name) => queue(signal, job(name))),
  );
  expect(results.map(({ status }) => status)).toEqual([
    "fulfilled",
    "rejected",
    "fulfilled",
  ]);
  expect(seen).toEqual([
    "a starts",
    "a ends",
    "b starts",
    "b ends",
    "c starts",
    "c ends",
  ]);
});

test("what is no longer wanted is left out", async () => {
  const queue = createQueue();
  const { signal } = new AbortController();
  const gone = new AbortController();
  const first = queue(signal, pause);
  let ran = false;
  const second = queue(gone.signal, () => {
    ran = true;
    return pause();
  });
  gone.abort(new Error("gone"));
  await first;
  await expect(second).rejects.toThrow("gone");
  expect(ran).toBe(false);
});
