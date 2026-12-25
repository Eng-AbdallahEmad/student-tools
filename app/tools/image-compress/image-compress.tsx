import { useEffect, useState } from "react";

import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import { compressedName } from "../shared/file-names";
import { JobError } from "../shared/job-error";
import { saveFile } from "../shared/save-file";
import { useSteps } from "../shared/use-steps";
import { makeZip } from "../shared/zip";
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
  type Compress,
} from "./batch";
import type { Compressed } from "./engine";
import { firstAnswer, type Goal, type SizeAnswer } from "./goal";
import {
  chosenFrom,
  fitsAlready,
  ignoresQuality,
  judge,
  mayPass,
  withChanges,
  type Chosen,
  type Version,
} from "./image";
import { overLimit, type OverLimit } from "./limits";
import {
  ChosenPanel,
  DonePanel,
  EmptyPanel,
  KeptPanel,
  LowerClarityPanel,
  ProblemPanel,
  TargetMissedPanel,
  TooLargePanel,
  WorkingPanel,
} from "./panels";
import { runCompress } from "./run";
import {
  readyBytes,
  SeveralChosenPanel,
  SeveralDonePanel,
  SeveralWorkingPanel,
} from "./several-panels";
import { compressText, type Problem } from "./text";

type SizeGoal = Extract<Goal, { by: "size" }>;

/** The original is the result, or a smaller version that missed the target. */
interface Outcome {
  chosen: Chosen;
  /** Null when no smaller version exists, so the original was kept. */
  version: Version | null;
  /** Less clarity was tried too, and it did not help. */
  smallest?: boolean;
}

/** The results for one image. No later step loses one of them. */
type Result =
  | { name: "done"; chosen: Chosen; goal: Goal; version: Version }
  | ({
      name: "kept";
      goal: Goal;
      /** The student asked for a quality, but this image has none. */
      noQuality?: boolean;
      /** The result for another goal. */
      previous?: Result;
    } & Outcome)
  | ({ name: "missed"; goal: SizeGoal } & Outcome & { version: Version });

interface ChosenState {
  name: "chosen";
  chosen: Chosen;
  previous?: Result;
}

interface SeveralDone {
  name: "several-done";
  items: BatchItem[];
  goal: Goal;
  stopped: Problem | null;
  previous?: SeveralDone;
}

type State =
  | { name: "empty" }
  | ChosenState
  | { name: "working"; chosen: Chosen; share: number; back: State }
  | Result
  | {
      name: "less-clear";
      chosen: Chosen;
      goal: SizeGoal;
      version: Version;
      strips: [string, string];
      currentBytes: number;
      back: State;
    }
  | { name: "too-large"; chosen: Chosen; over: OverLimit }
  | {
      name: "problem";
      chosen: Chosen;
      problem: Problem;
      previous?: Result;
      tryAgain?: () => void;
    }
  | { name: "several-chosen"; items: BatchItem[]; previous?: SeveralDone }
  | {
      name: "several-working";
      items: BatchItem[];
      goal: Goal;
      progress: BatchProgress;
      previous?: SeveralDone;
    }
  | SeveralDone;

const bytesOf = ({ version, chosen }: Result) =>
  version ? version.bytes : chosen.shown.bytes;

const compressForBatch: Compress = async (file, info, goal, options) => {
  const { version } = await runCompress({ file, info, goal }, options);
  return withChanges(info.type, version);
};

const zipName = "images-compressed.zip";

const download = ({ file }: Chosen, { blob, type }: Compressed) =>
  saveFile(blob, compressedName(file.name, type));

/** Outside the component, so finished rows are not drawn again. */
const downloadItem = (item: BatchItem) => {
  if ("version" in item.state) download(item, item.state.version);
};

/** Adverts never stand on a page that waits or reports a problem. */
function mayShowAds(state: State): boolean {
  switch (state.name) {
    case "working":
    case "too-large":
    case "problem":
    case "several-working":
      return false;
    case "several-chosen":
    case "several-done":
      return (
        !state.items.some(({ state: { name } }) =>
          ["problem", "too-large"].includes(name),
        ) && !("stopped" in state && state.stopped)
      );
    default:
      return true;
  }
}

export function ImageCompress({ tool }: { tool: ToolData }) {
  const { locale, text } = tool;
  const t = compressText[locale];
  const [answer, setAnswer] = useState<SizeAnswer>(firstAnswer);
  const [state, steps] = useSteps<State>({ name: "empty" });

  // The browser keeps these pictures in memory until they are released.
  const strips = state.name === "less-clear" ? state.strips : null;
  useEffect(
    () => () => strips?.forEach((url) => URL.revokeObjectURL(url)),
    [strips],
  );

  function choose(files: File[]) {
    if (files.length === 1) void chooseOne(files[0]);
    else chooseSeveral(files);
  }

  async function chooseOne(file: File) {
    const chosen = chosenFrom(file);
    // A file from a cloud app can take a while to read, so show it at once.
    const step = steps.go({ name: "chosen", chosen });
    const problem = await findProblem(chosen);
    if (problem) step.update(problem);
  }

  function chooseSeveral(files: File[]) {
    const items = batchFrom(files);
    const step = steps.go({ name: "several-chosen", items });
    for (const { id, file, check } of items) {
      void check.then((result) => {
        const problem = problemFrom(file.size, result);
        if (!problem) return;
        step.update((now) =>
          now.name === "several-chosen"
            ? { ...now, items: withState(now.items, id, problem) }
            : now,
        );
      });
    }
  }

  /** Compresses the images that are not ready yet, and keeps the others. */
  async function startSeveral(
    { items, previous }: { items: BatchItem[]; previous?: SeveralDone },
    goal: Goal,
  ) {
    const step = steps.go({
      name: "several-working",
      items,
      goal,
      progress: { share: 0, position: 1, total: items.length },
      previous,
    });
    const update = (
      change: (now: { items: BatchItem[]; progress: BatchProgress }) => object,
    ) =>
      step.update((now) =>
        now.name === "several-working" ? { ...now, ...change(now) } : now,
      );
    const stopped = await runBatch({
      items,
      goal,
      signal: step.signal,
      compress: compressForBatch,
      onItem: (id, state) =>
        update((now) => ({ items: withState(now.items, id, state) })),
      onProgress: (progress) => update(() => ({ progress })),
    });
    step.update((now) =>
      now.name === "several-working"
        ? { name: "several-done", items: now.items, goal, stopped, previous }
        : now,
    );
  }

  /** Stops at once, and keeps every image that is ready. */
  function cancelSeveral() {
    steps.go((now) => {
      if (now.name !== "several-working") return now;
      const { goal, previous } = now;
      const items = afterCancel(now.items);
      return items.some(isReady)
        ? { name: "several-done", items, goal, stopped: null, previous }
        : { name: "several-chosen", items, previous };
    });
  }

  /** The question about the size, already open at the typed size. */
  const askForSize = () =>
    setAnswer((now) => ({ ...now, choice: "other", otherBy: "size" }));

  async function findProblem(chosen: Chosen): Promise<State | null> {
    const check = await chosen.check;
    const over = overLimit(chosen.file.size, check);
    if (over) return { name: "too-large", chosen, over };
    if (check.ok) return null;
    return {
      name: "problem",
      chosen,
      problem: check.problem,
      tryAgain: mayPass(check.problem)
        ? () => void chooseOne(chosen.file)
        : undefined,
    };
  }

  /** Runs one job, with its progress and problems on screen. */
  async function work(
    chosen: Chosen,
    goal: Goal,
    options: {
      /** Where cancel leads. */
      back: ChosenState | Result;
      current?: Blob;
      finish: (version: Version, strips?: Blob[]) => State;
    },
  ) {
    const { back, current, finish } = options;
    const working = (share: number): State => ({
      name: "working",
      chosen,
      share,
      back,
    });
    const step = steps.go(working(0));

    const problem = await findProblem(chosen);
    const check = await chosen.check;
    if (problem || !check.ok) {
      if (problem) step.update(problem);
      return;
    }
    try {
      const { version, strips: parts } = await runCompress(
        { file: chosen.file, info: check.info, goal, current },
        {
          signal: step.signal,
          onProgress: (share) => step.update(working(share)),
        },
      );
      if (step.signal.aborted) return;
      step.update(finish(withChanges(check.info.type, version), parts));
    } catch (error) {
      const code = error instanceof JobError ? error.code : "failed";
      step.update({
        name: "problem",
        chosen,
        problem: code,
        previous: back.name === "chosen" ? back.previous : back,
        tryAgain: mayPass(code)
          ? () => void work(chosen, goal, options)
          : undefined,
      });
    }
  }

  /** Nothing to do, but only when the file really is an image. */
  async function keep(from: ChosenState, goal: Goal) {
    const { chosen, previous } = from;
    const step = steps.go(from);
    // The check is nearly always done by now. A slow file shows that it waits.
    const slow = setTimeout(
      () => step.update({ name: "working", chosen, share: 0, back: from }),
      200,
    );
    const problem = await findProblem(chosen);
    clearTimeout(slow);
    step.update(
      problem ?? { name: "kept", chosen, goal, version: null, previous },
    );
  }

  function start(from: ChosenState, goal: Goal) {
    const { chosen, previous } = from;
    if (fitsAlready(chosen.file.size, goal)) {
      void keep(from, goal);
      return;
    }
    void work(chosen, goal, {
      back: from,
      finish: (version) => {
        const verdict = judge(version.bytes, chosen.file.size, goal);
        if (verdict === "kept") {
          const noQuality = ignoresQuality(goal, version);
          return {
            name: "kept",
            chosen,
            goal,
            version: null,
            noQuality,
            previous,
          };
        }
        return verdict === "missed" && goal.by === "size"
          ? { name: "missed", chosen, goal, version }
          : { name: "done", chosen, goal, version };
      },
    });
  }

  /** The same image for another goal. The result stays one button away. */
  const askAgain = (result: Result) =>
    steps.go({ name: "chosen", chosen: result.chosen, previous: result });

  function goSmaller(
    goal: SizeGoal,
    back: Extract<Result, { name: "kept" | "missed" }>,
  ) {
    const { chosen } = back;
    const current = back.version?.blob ?? chosen.file;
    void work(chosen, goal, {
      back,
      current,
      finish: (version, parts) => {
        if (version.bytes >= current.size || !parts) {
          return { ...back, smallest: true };
        }
        const [now, smaller] = parts.map((part) => URL.createObjectURL(part));
        return {
          name: "less-clear",
          chosen,
          goal,
          version,
          strips: [now, smaller],
          currentBytes: current.size,
          back,
        };
      },
    });
  }

  const another = () => steps.go({ name: "empty" });

  async function downloadZip(items: BatchItem[]) {
    const { signal } = steps.current();
    const zip = await makeZip(zipEntries(items));
    if (!signal.aborted) saveFile(zip, zipName);
  }

  const backTo = (previous?: SeveralDone) =>
    previous && (() => void steps.go(previous));

  function panel() {
    switch (state.name) {
      case "empty":
        return (
          <EmptyPanel
            locale={locale}
            privacy={text.privacy ?? getMessages(locale).tool.privacy}
            answer={answer}
            onAnswer={setAnswer}
            onFiles={choose}
          />
        );
      case "chosen":
        return (
          <ChosenPanel
            locale={locale}
            file={state.chosen.shown}
            answer={answer}
            onAnswer={setAnswer}
            onStart={(goal) => start(state, goal)}
            onFiles={choose}
            earlierBytes={state.previous && bytesOf(state.previous)}
            onBack={() => state.previous && steps.go(state.previous)}
          />
        );
      case "working":
        return (
          <WorkingPanel
            locale={locale}
            file={state.chosen.shown}
            percent={state.share * 100}
            onCancel={() => steps.go(state.back)}
          />
        );
      case "done":
        return (
          <DonePanel
            locale={locale}
            file={state.chosen.shown}
            resultBytes={state.version.bytes}
            goal={state.goal}
            changes={state.version.changes}
            noQuality={ignoresQuality(state.goal, state.version)}
            onDownload={() => download(state.chosen, state.version)}
            onSetSize={() => {
              askForSize();
              askAgain(state);
            }}
            onAnother={another}
          />
        );
      case "kept": {
        const { goal } = state;
        return (
          <KeptPanel
            locale={locale}
            file={state.chosen.shown}
            goal={goal}
            smallest={state.smallest}
            noQuality={state.noQuality}
            earlierBytes={state.previous && bytesOf(state.previous)}
            onGoSmaller={() => goal.by === "size" && goSmaller(goal, state)}
            onSetSize={() => {
              askForSize();
              askAgain(state);
            }}
            onBack={() => state.previous && steps.go(state.previous)}
            onAnother={another}
          />
        );
      }
      case "missed":
        return (
          <TargetMissedPanel
            locale={locale}
            file={state.chosen.shown}
            resultBytes={state.version.bytes}
            targetBytes={state.goal.bytes}
            changes={state.version.changes}
            smallest={state.smallest}
            onDownload={() => download(state.chosen, state.version)}
            onGoSmaller={() => goSmaller(state.goal, state)}
            onChangeTarget={() => askAgain(state)}
            onAnother={another}
          />
        );
      case "less-clear":
        return (
          <LowerClarityPanel
            locale={locale}
            current={{ src: state.strips[0], bytes: state.currentBytes }}
            smaller={{ src: state.strips[1], bytes: state.version.bytes }}
            targetBytes={state.goal.bytes}
            onBack={() => steps.go(state.back)}
            onDownload={() => download(state.chosen, state.version)}
          />
        );
      case "too-large":
        return (
          <TooLargePanel
            locale={locale}
            file={state.chosen.shown}
            over={state.over}
            onFiles={choose}
          />
        );
      case "problem": {
        const { previous } = state;
        return (
          <ProblemPanel
            locale={locale}
            file={state.chosen.shown}
            problem={state.problem}
            current={
              previous && {
                bytes: bytesOf(previous),
                canDownload: previous.version !== null,
              }
            }
            onBack={() => previous && steps.go(previous)}
            onDownload={() =>
              previous?.version && download(state.chosen, previous.version)
            }
            onTryAgain={state.tryAgain}
            onFiles={choose}
          />
        );
      }
      case "several-chosen":
        return (
          <SeveralChosenPanel
            locale={locale}
            items={state.items}
            answer={answer}
            onAnswer={setAnswer}
            onStart={(goal) => void startSeveral(state, goal)}
            onFiles={choose}
            onBack={backTo(state.previous)}
          />
        );
      case "several-working":
        return (
          <SeveralWorkingPanel
            locale={locale}
            items={state.items}
            goal={state.goal}
            progress={state.progress}
            onCancel={cancelSeveral}
            onDownload={downloadItem}
          />
        );
      case "several-done": {
        const { ready, total, compressed } = summaryOf(state.items);
        const complete = ready === total && compressed > 0;
        return (
          <SeveralDonePanel
            locale={locale}
            items={state.items}
            goal={state.goal}
            stopped={state.stopped}
            onDownload={downloadItem}
            onDownloadAll={() => downloadZip(state.items)}
            onRest={() => void startSeveral(state, state.goal)}
            onSetSize={() => {
              askForSize();
              steps.go({
                name: "several-chosen",
                items: startAgain(state.items),
                previous: { ...state, previous: undefined },
              });
            }}
            onBack={complete ? undefined : backTo(state.previous)}
            onAnother={another}
          />
        );
      }
    }
  }

  function announcement(): string {
    switch (state.name) {
      case "working":
      case "several-working": {
        const { share } = state.name === "working" ? state : state.progress;
        // Every percent would never let a screen reader finish a sentence.
        const quarter = Math.floor(share * 4) * 25;
        return quarter > 0 && quarter < 100 ? t.progress(quarter) : "";
      }
      case "done":
      case "missed":
      case "less-clear":
        return t.sizeNow(formatBytes(state.version.bytes));
      case "several-done":
        return state.items.some(isReady)
          ? t.sizeNow(readyBytes(state.items))
          : "";
      default:
        return "";
    }
  }

  return (
    <ToolPage tool={tool} ads={mayShowAds(state)}>
      <ToolStage state={state.name} announcement={announcement()}>
        {panel()}
      </ToolStage>
    </ToolPage>
  );
}
