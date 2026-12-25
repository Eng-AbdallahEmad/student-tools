import { expect, test } from "vitest";

import {
  addRun,
  afterReload,
  emptyRecord,
  nextStep,
  suggestedLimit,
  type LimitStep,
  type TestRecord,
} from "./limit-steps";

const step = (series: LimitStep["series"], size: number): LimitStep => ({
  file: `${series}-${size}`,
  series,
  label: String(size),
  pixels: size,
  bytes: size,
});
const steps = [
  step("pixels", 12),
  step("pixels", 24),
  step("pixels", 36),
  step("bytes", 10),
  step("bytes", 25),
];
const passed = (...files: string[]): TestRecord => ({
  ...emptyRecord,
  results: Object.fromEntries(files.map((file) => [file, "passed"])),
});

test("a step passes after three runs, each fast enough", () => {
  let record = emptyRecord;
  for (const seconds of [4, 5]) record = addRun(record, "pixels-12", seconds);
  expect(nextStep(steps, record)?.file).toBe("pixels-12");
  record = addRun(record, "pixels-12", 20);
  expect(record.results).toEqual({ "pixels-12": "passed" });
  expect(nextStep(steps, record)?.file).toBe("pixels-24");
});

test("one slow run ends the step", () => {
  const record = addRun(emptyRecord, "pixels-12", 20.1);
  expect(record.results).toEqual({ "pixels-12": "slow" });
});

test("a crash is found after the reload, and ends only its own series", () => {
  const crashed = afterReload({
    ...passed("pixels-12"),
    running: "pixels-24",
  });
  expect(crashed.results["pixels-24"]).toBe("crashed");
  expect(crashed.running).toBeNull();
  expect(nextStep(steps, crashed)?.file).toBe("bytes-10");
  expect(afterReload(crashed)).toBe(crashed);

  const both = {
    ...crashed,
    results: { ...crashed.results, "bytes-10": "slow" },
  };
  expect(nextStep(steps, both)).toBeNull();
});

test("the limit is one step below the highest that passed", () => {
  const record = passed("pixels-12", "pixels-24", "bytes-10");
  expect(suggestedLimit(steps, record, "pixels")?.file).toBe("pixels-12");
  expect(suggestedLimit(steps, record, "bytes")).toBeNull();
});
