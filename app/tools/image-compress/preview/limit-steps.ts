// The rules of the phone test, without the page around them.

export interface LimitStep {
  file: string;
  series: "pixels" | "bytes";
  /** What the step is called in PLAN.md, such as "50 MP". */
  label: string;
  pixels: number;
  bytes: number;
}

export type StepResult = "passed" | "crashed" | "slow" | (string & {});

export interface TestRecord {
  /** The step that is running now. It is saved before the work starts. */
  running: string | null;
  /** Seconds of each finished run. */
  times: Record<string, number[]>;
  results: Record<string, StepResult>;
}

export const emptyRecord: TestRecord = { running: null, times: {}, results: {} };
export const runsPerStep = 3;
export const slowestRun = 20;

/** After a crash the page starts again, and the running step is still saved. */
export function afterReload(record: TestRecord): TestRecord {
  if (record.running === null) return record;
  return {
    ...record,
    running: null,
    results: { ...record.results, [record.running]: "crashed" },
  };
}

export function addRun(
  record: TestRecord,
  file: string,
  seconds: number,
): TestRecord {
  const times = [...(record.times[file] ?? []), seconds];
  const result =
    seconds > slowestRun
      ? "slow"
      : times.length >= runsPerStep
        ? "passed"
        : undefined;
  return {
    running: null,
    times: { ...record.times, [file]: times },
    results: result ? { ...record.results, [file]: result } : record.results,
  };
}

const failed = (record: TestRecord, step: LimitStep) => {
  const result = record.results[step.file];
  return result !== undefined && result !== "passed";
};

/** The next step to run. A series ends at its first failure. */
export function nextStep(
  steps: LimitStep[],
  record: TestRecord,
): LimitStep | null {
  for (const series of ["pixels", "bytes"] as const) {
    const own = steps.filter((step) => step.series === series);
    if (own.some((step) => failed(record, step))) continue;
    const next = own.find((step) => record.results[step.file] === undefined);
    if (next) return next;
  }
  return null;
}

/** One step below the highest that passed. Null when that is not known yet. */
export function suggestedLimit(
  steps: LimitStep[],
  record: TestRecord,
  series: LimitStep["series"],
): LimitStep | null {
  const passed = steps.filter(
    (step) =>
      step.series === series && record.results[step.file] === "passed",
  );
  return passed.at(-2) ?? null;
}
