import { useEffect, useRef, useState } from "react";

import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import { compressedName } from "../shared/file-names";
import { JobError } from "../shared/job-error";
import { saveFile } from "../shared/save-file";
import { makeZip } from "../shared/zip";
import {
  afterCancel,
  batchFrom,
  isReady,
  problemFrom,
  runBatch,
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

type State =
  | { name: "empty" }
  | { name: "chosen"; chosen: Chosen }
  | { name: "working"; chosen: Chosen; share: number; back: State }
  | { name: "done"; chosen: Chosen; goal: Goal; version: Version }
  | ({ name: "kept"; goal: Goal } & Outcome)
  | ({ name: "missed"; goal: SizeGoal } & Outcome & { version: Version })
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
      tryAgain?: () => void;
    }
  | { name: "several-chosen"; items: BatchItem[] }
  | {
      name: "several-working";
      items: BatchItem[];
      goal: Goal;
      progress: BatchProgress;
    }
  | {
      name: "several-done";
      items: BatchItem[];
      goal: Goal;
      stopped: Problem | null;
    };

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
  const [state, setState] = useState<State>({ name: "empty" });
  const job = useRef<AbortController>(null);

  // Leaving the page ends the work.
  useEffect(() => () => job.current?.abort(), []);

  // The browser keeps these pictures in memory until they are released.
  const strips = state.name === "less-clear" ? state.strips : null;
  useEffect(
    () => () => strips?.forEach((url) => URL.revokeObjectURL(url)),
    [strips],
  );

  /** Ends the previous work. Its answer, if it still comes, is ignored. */
  function newJob(): AbortSignal {
    job.current?.abort();
    job.current = new AbortController();
    return job.current.signal;
  }

  function choose(files: File[]) {
    if (files.length === 1) void chooseOne(files[0]);
    else chooseSeveral(files);
  }

  async function chooseOne(file: File) {
    const signal = newJob();
    const chosen = chosenFrom(file);
    // A file from a cloud app can take a while to read, so show it at once.
    setState({ name: "chosen", chosen });
    const problem = await findProblem(chosen);
    if (problem && !signal.aborted) setState(problem);
  }

  function chooseSeveral(files: File[]) {
    const signal = newJob();
    const items = batchFrom(files);
    setState({ name: "several-chosen", items });
    for (const { id, file, check } of items) {
      void check.then((result) => {
        const problem = problemFrom(file.size, result);
        if (!problem || signal.aborted) return;
        setState((now) =>
          "items" in now
            ? { ...now, items: withState(now.items, id, problem) }
            : now,
        );
      });
    }
  }

  /** Compresses the images that are not ready yet, and keeps the others. */
  async function startSeveral(items: BatchItem[], goal: Goal) {
    const signal = newJob();
    const first = { share: 0, position: 1, total: items.length };
    setState({ name: "several-working", items, goal, progress: first });
    const update = (
      change: (now: { items: BatchItem[]; progress: BatchProgress }) => object,
    ) =>
      setState((now) =>
        now.name === "several-working" ? { ...now, ...change(now) } : now,
      );
    const stopped = await runBatch({
      items,
      goal,
      signal,
      compress: compressForBatch,
      onItem: (id, state) =>
        update((now) => ({ items: withState(now.items, id, state) })),
      onProgress: (progress) => update(() => ({ progress })),
    });
    if (signal.aborted) return;
    setState((now) =>
      now.name === "several-working"
        ? { name: "several-done", items: now.items, goal, stopped }
        : now,
    );
  }

  /** Stops at once, and keeps every image that is ready. */
  function cancelSeveral() {
    newJob();
    setState((now) => {
      if (now.name !== "several-working") return now;
      const items = afterCancel(now.items);
      return items.some(isReady)
        ? { name: "several-done", items, goal: now.goal, stopped: null }
        : { name: "several-chosen", items };
    });
  }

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
      back: State;
      current?: Blob;
      finish: (version: Version, strips?: Blob[]) => State;
    },
  ) {
    const { back, current, finish } = options;
    const signal = newJob();
    const show = (next: State) => {
      if (!signal.aborted) setState(next);
    };
    show({ name: "working", chosen, share: 0, back });

    const problem = await findProblem(chosen);
    const check = await chosen.check;
    if (problem || !check.ok) {
      if (problem) show(problem);
      return;
    }
    try {
      const { version, strips: parts } = await runCompress(
        { file: chosen.file, info: check.info, goal, current },
        {
          signal,
          onProgress: (share) => show({ name: "working", chosen, share, back }),
        },
      );
      if (signal.aborted) return;
      show(finish(withChanges(check.info.type, version), parts));
    } catch (error) {
      const code = error instanceof JobError ? error.code : "failed";
      show({
        name: "problem",
        chosen,
        problem: code,
        tryAgain: mayPass(code)
          ? () => void work(chosen, goal, options)
          : undefined,
      });
    }
  }

  function start(chosen: Chosen, goal: Goal) {
    if (fitsAlready(chosen.file.size, goal)) {
      setState({ name: "kept", chosen, goal, version: null });
      return;
    }
    void work(chosen, goal, {
      back: { name: "chosen", chosen },
      finish: (version) => {
        const verdict = judge(version.bytes, chosen.file.size, goal);
        if (verdict === "kept") {
          return { name: "kept", chosen, goal, version: null };
        }
        return verdict === "missed" && goal.by === "size"
          ? { name: "missed", chosen, goal, version }
          : { name: "done", chosen, goal, version };
      },
    });
  }

  function goSmaller(goal: SizeGoal, back: State & Outcome) {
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

  const another = () => setState({ name: "empty" });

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
            onStart={(goal) => start(state.chosen, goal)}
            onFiles={choose}
          />
        );
      case "working":
        return (
          <WorkingPanel
            locale={locale}
            file={state.chosen.shown}
            percent={state.share * 100}
            onCancel={() => {
              newJob();
              setState(state.back);
            }}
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
            onDownload={() => download(state.chosen, state.version)}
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
            onGoSmaller={() => goal.by === "size" && goSmaller(goal, state)}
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
          />
        );
      case "less-clear":
        return (
          <LowerClarityPanel
            locale={locale}
            current={{ src: state.strips[0], bytes: state.currentBytes }}
            smaller={{ src: state.strips[1], bytes: state.version.bytes }}
            targetBytes={state.goal.bytes}
            onBack={() => setState(state.back)}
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
      case "problem":
        return (
          <ProblemPanel
            locale={locale}
            file={state.chosen.shown}
            problem={state.problem}
            onTryAgain={state.tryAgain}
            onFiles={choose}
          />
        );
      case "several-chosen":
        return (
          <SeveralChosenPanel
            locale={locale}
            items={state.items}
            answer={answer}
            onAnswer={setAnswer}
            onStart={(goal) => void startSeveral(state.items, goal)}
            onFiles={choose}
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
      case "several-done":
        return (
          <SeveralDonePanel
            locale={locale}
            items={state.items}
            goal={state.goal}
            stopped={state.stopped}
            onDownload={downloadItem}
            onDownloadAll={async () =>
              saveFile(await makeZip(zipEntries(state.items)), zipName)
            }
            onRest={() => void startSeveral(state.items, state.goal)}
            onAnother={another}
          />
        );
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
