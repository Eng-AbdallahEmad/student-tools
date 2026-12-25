import {
  afterCancel,
  batchFrom,
  isReady,
  problemFrom,
  runBatch,
  startAgain,
  summaryOf,
  withState,
  zipEntries,
  type BatchItem,
  type BatchProgress,
  type Finished,
  type ItemState,
  type NameOf,
  type Work,
} from "./batch";
import type { Chosen, Problem, Version } from "./image-file";
import { goBack, remember, type Remembered } from "./earlier";
import { saveFile } from "./save-file";
import type { createSteps, Step } from "./use-steps";
import { loadZip, makeZip } from "./zip";

// The steps of a tool that takes several images. A tool can have more steps of
// its own beside these.

export interface SeveralChosen<Goal, Done extends Finished> extends Remembered<
  SeveralDone<Goal, Done>
> {
  name: "several-chosen";
  items: BatchItem<Done>[];
}

export interface SeveralWorking<Goal, Done extends Finished> extends Remembered<
  SeveralDone<Goal, Done>
> {
  name: "several-working";
  items: BatchItem<Done>[];
  goal: Goal;
  progress: BatchProgress;
}

export interface SeveralDone<Goal, Done extends Finished> extends Remembered<
  SeveralDone<Goal, Done>
> {
  name: "several-done";
  items: BatchItem<Done>[];
  goal: Goal;
  /** What stopped all the images that are left. */
  stopped: Problem | null;
}

export type SeveralState<Goal, Done extends Finished> =
  | SeveralChosen<Goal, Done>
  | SeveralWorking<Goal, Done>
  | SeveralDone<Goal, Done>;

type Steps<State> = ReturnType<typeof createSteps<State>>;

/** The student got at least one new file. */
const hasFile = (items: BatchItem[]) => summaryOf(items).made > 0;

export const saveVersion = (
  { file }: Pick<Chosen, "file">,
  version: Version,
  nameOf: NameOf,
) => saveFile(version.blob, nameOf(file.name, version));

/** Make it once, outside the component, so finished rows are not drawn again. */
export const itemSaver = (nameOf: NameOf) => (item: BatchItem) => {
  if ("version" in item.state) saveVersion(item, item.state.version, nameOf);
};

/** Adverts never stand on a page that reports a problem. */
export const showsProblem = <Goal, Done extends Finished>(
  state: SeveralState<Goal, Done>,
): boolean =>
  ("stopped" in state && state.stopped !== null) ||
  state.items.some(
    ({ state: { name } }) => name === "problem" || name === "too-large",
  );

export function severalSteps<
  State extends { name: string },
  Goal,
  Done extends Finished,
>({
  steps: allSteps,
  work,
  nameOf,
  zipName,
}: {
  /** The steps of the tool, which must include the SeveralState steps. */
  steps: Steps<State | SeveralState<Goal, Done>>;
  work: Work<Goal, Done>;
  nameOf: NameOf;
  zipName: string;
}) {
  type Own = SeveralState<Goal, Done>;
  // Every change below looks at the name first, so another step of the tool
  // passes through unchanged. TypeScript cannot follow that for any State.
  const steps = allSteps as unknown as Steps<Own>;

  /**
   * What the first bytes say about each image. They can arrive after the next
   * step began, and every step that shows the images needs them.
   */
  function learn(step: Step<Own>, items: BatchItem<Done>[]) {
    for (const { id, file, check, info: known } of items) {
      if (known) continue;
      void check.then((result) => {
        const problem = problemFrom(file.size, result);
        const info = result.ok ? result.info : undefined;
        step.update((now) => {
          const items = now.items.map((item) =>
            item.id === id ? { ...item, info } : item,
          );
          // While the images are worked on, the work finds the problem itself.
          return problem && now.name === "several-chosen"
            ? { ...now, items: withState(items, id, problem) }
            : { ...now, items };
        });
      });
    }
  }

  function choose(files: File[]) {
    const items = batchFrom<Done>(files);
    learn(steps.go({ name: "several-chosen", items }), items);
  }

  /** Works on the images that are not ready yet, and keeps the others. */
  async function start(
    from: Pick<SeveralChosen<Goal, Done>, "items" | "earlier">,
    goal: Goal,
  ) {
    const { items, earlier } = from;
    if (items.length > 1) loadZip();
    const step = steps.go({
      name: "several-working",
      items,
      goal,
      progress: { share: 0, position: 1, total: items.length },
      earlier,
    });
    learn(step, items);
    const update = (
      change: (now: SeveralWorking<Goal, Done>) => SeveralWorking<Goal, Done>,
    ) =>
      step.update((now) =>
        now.name === "several-working" ? change(now) : now,
      );
    const stopped = await runBatch<Goal, Done>({
      items,
      goal,
      signal: step.signal,
      work,
      onItem: (id: number, state: ItemState<Done>) =>
        update((now) => ({ ...now, items: withState(now.items, id, state) })),
      onProgress: (progress) => update((now) => ({ ...now, progress })),
    });
    step.update((now) =>
      now.name === "several-working"
        ? { name: "several-done", items: now.items, goal, stopped, earlier }
        : now,
    );
  }

  /** Stops at once, and keeps every image that is ready. */
  function cancel(from: SeveralWorking<Goal, Done>) {
    const step = steps.go((now) => {
      if (now.name !== "several-working") return now;
      const { goal, earlier } = now;
      const items = afterCancel(now.items);
      return items.some(isReady)
        ? { name: "several-done", items, goal, stopped: null, earlier }
        : { name: "several-chosen", items, earlier };
    });
    learn(step, from.items);
  }

  /** The same images for another goal. */
  function askAgain(done: SeveralDone<Goal, Done>) {
    const items = startAgain(done.items);
    const earlier = remember(done, hasFile(done.items));
    learn(steps.go({ name: "several-chosen", items, earlier }), items);
  }

  /** Leads to the result before this one. Undefined when there is none. */
  function back(state: Own) {
    const from =
      state.name === "several-done" && hasFile(state.items) ? state : undefined;
    const earlier = goBack(state.earlier, from);
    return earlier ? () => void steps.go(earlier) : undefined;
  }

  async function downloadZip(items: BatchItem[]) {
    const { signal } = steps.current();
    const zip = await makeZip(zipEntries(items, nameOf));
    if (!signal.aborted) saveFile(zip, zipName);
  }

  return { choose, start, cancel, askAgain, back, downloadZip };
}
