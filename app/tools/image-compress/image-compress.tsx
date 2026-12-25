import { useEffect, useState } from "react";

import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import {
  chosenFrom,
  mayPass,
  withChanges,
  type Chosen,
  type Problem,
  type Version,
} from "../shared/image-file";
import {
  DecoderCredits,
  ProblemPanel,
  TooLargePanel,
  WorkingPanel,
} from "../shared/image-panels";
import { isReady } from "../shared/batch";
import { goBack, remember, type Remembered } from "../shared/earlier";
import { readyBytes } from "../shared/batch-panels";
import { typeName, type ImageInfo } from "../shared/image-info";
import { JobError } from "../shared/job-error";
import { overLimit, type OverLimit } from "../shared/limits";
import {
  itemSaver,
  saveVersion,
  severalSteps,
  showsProblem,
  type SeveralState,
} from "../shared/several";
import { useSteps } from "../shared/use-steps";
import { nameOf, workWith, type CompressDone } from "./batch";
import { firstAnswer, type Goal, type SizeAnswer } from "./goal";
import { fitsAlready, ignoresQuality, judge } from "./image";
import {
  ChosenPanel,
  DonePanel,
  EmptyPanel,
  KeptPanel,
  LowerClarityPanel,
  TargetMissedPanel,
} from "./panels";
import { runCompress } from "./run";
import {
  SeveralChosenPanel,
  SeveralDonePanel,
  SeveralWorkingPanel,
} from "./several-panels";
import { compressText } from "./text";

type SizeGoal = Extract<Goal, { by: "size" }>;

/** The original is the result, or a smaller version that missed the target. */
interface Outcome {
  chosen: Chosen;
  /** Null when no smaller version exists, so the original was kept. */
  version: Version | null;
  /** Less clarity was tried too, and it did not help. */
  smallest?: boolean;
}

/** The results for one image. See earlier.ts: none of them is ever lost. */
type Result = Remembered<Result> &
  (
    | { name: "done"; chosen: Chosen; goal: Goal; version: Version }
    | ({
        name: "kept";
        goal: Goal;
        /** The student asked for a quality, but this image has none. */
        noQuality?: boolean;
      } & Outcome)
    | ({ name: "missed"; goal: SizeGoal } & Outcome & { version: Version })
  );

interface ChosenState extends Remembered<Result> {
  name: "chosen";
  chosen: Chosen;
  /** A HEIC photo always becomes a JPG. Known after the first bytes. */
  heic?: boolean;
}

type State =
  | { name: "empty" }
  | ChosenState
  | {
      name: "working";
      chosen: Chosen;
      share: number;
      back: ChosenState | Result;
    }
  | Result
  | {
      name: "less-clear";
      chosen: Chosen;
      goal: SizeGoal;
      version: Version;
      strips: [string, string];
      currentBytes: number;
      back: Result;
    }
  | { name: "too-large"; chosen: Chosen; over: OverLimit }
  | ({
      name: "problem";
      chosen: Chosen;
      problem: Problem;
      tryAgain?: () => void;
    } & Remembered<Result>)
  | SeveralState<Goal, CompressDone>;

const hasFile = ({ version }: Result) => version !== null;
const bytesOf = ({ version, chosen }: Result) =>
  version ? version.bytes : chosen.shown.bytes;

const earlierBytes = ({ earlier: [latest] = [] }: Remembered<Result>) =>
  latest && bytesOf(latest);

const compressItem = workWith(async (file, info, goal, options) => {
  const { version } = await runCompress({ file, info, goal }, options);
  return withChanges(typeName(info), version);
});

const download = (chosen: Chosen, version: Version) =>
  saveVersion(chosen, version, nameOf);

const downloadItem = itemSaver(nameOf);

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
      return !showsProblem(state);
    default:
      return true;
  }
}

export function ImageCompress({ tool }: { tool: ToolData }) {
  const { locale, text } = tool;
  const t = compressText[locale];
  const [answer, setAnswer] = useState<SizeAnswer>(firstAnswer);
  const [state, steps] = useSteps<State>({ name: "empty" });

  const several = severalSteps<State, Goal, CompressDone>({
    steps,
    work: compressItem,
    nameOf,
    zipName: "images-compressed.zip",
  });

  // The browser keeps these pictures in memory until they are released.
  const strips = state.name === "less-clear" ? state.strips : null;
  useEffect(
    () => () => strips?.forEach((url) => URL.revokeObjectURL(url)),
    [strips],
  );

  function choose(files: File[]) {
    if (files.length === 1) void chooseOne(files[0]);
    else several.choose(files);
  }

  const chooseOne = (file: File) =>
    ask({ name: "chosen", chosen: chosenFrom(file) });

  /**
   * Shows an image with the question, at once. A file from a cloud app can take
   * a while to read, and then what its first bytes say comes later.
   */
  async function ask(state: ChosenState) {
    const { chosen } = state;
    const step = steps.go(state);
    const problem = await findProblem(chosen);
    const check = await chosen.check;
    if (problem) step.update(problem);
    else if (check.ok && check.info.heic) step.update({ ...state, heic: true });
  }

  /** Leads to the result before this one. */
  function back(from: State & Remembered<Result>) {
    const current = "version" in from && hasFile(from as Result);
    const earlier = goBack(
      from.earlier,
      current ? (from as Result) : undefined,
    );
    if (earlier) steps.go(earlier);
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
      finish: (version: Version, strips?: Blob[], info?: ImageInfo) => State;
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
      step.update(
        finish(withChanges(typeName(check.info), version), parts, check.info),
      );
    } catch (error) {
      const code = error instanceof JobError ? error.code : "failed";
      step.update({
        name: "problem",
        chosen,
        problem: code,
        earlier:
          back.name === "chosen" ? back.earlier : remember(back, hasFile(back)),
        tryAgain: mayPass(code)
          ? () => void work(chosen, goal, options)
          : undefined,
      });
    }
  }

  /** Nothing to do, but only when the file really is an image. */
  async function keep(from: ChosenState, goal: Goal) {
    const { chosen, earlier } = from;
    const step = steps.go(from);
    // The check is nearly always done by now. A slow file shows that it waits.
    const slow = setTimeout(
      () => step.update({ name: "working", chosen, share: 0, back: from }),
      200,
    );
    const problem = await findProblem(chosen);
    const check = await chosen.check;
    clearTimeout(slow);
    if (step.signal.aborted) return;
    if (!problem && check.ok && check.info.heic) {
      compress(from, goal);
      return;
    }
    step.update(
      problem ?? { name: "kept", chosen, goal, version: null, earlier },
    );
  }

  function start(from: ChosenState, goal: Goal) {
    if (fitsAlready(from.chosen.file.size, goal)) void keep(from, goal);
    else compress(from, goal);
  }

  function compress(from: ChosenState, goal: Goal) {
    const { chosen, earlier } = from;
    void work(chosen, goal, {
      back: from,
      finish: (version, _, info) => {
        const verdict = judge(version.bytes, chosen.file.size, goal, info);
        if (verdict === "kept") {
          const noQuality = ignoresQuality(goal, version);
          return {
            name: "kept",
            chosen,
            goal,
            version: null,
            noQuality,
            earlier,
          };
        }
        return verdict === "missed" && goal.by === "size"
          ? { name: "missed", chosen, goal, version, earlier }
          : { name: "done", chosen, goal, version, earlier };
      },
    });
  }

  /** The same image for another goal. */
  const askAgain = (result: Result) =>
    void ask({
      name: "chosen",
      chosen: result.chosen,
      heic: result.version?.changes.type?.from === "HEIC",
      earlier: remember(result, hasFile(result)),
    });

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
            heic={state.heic}
            answer={answer}
            onAnswer={setAnswer}
            onStart={(goal) => start(state, goal)}
            onFiles={choose}
            earlierBytes={earlierBytes(state)}
            onBack={() => back(state)}
          />
        );
      case "working":
        return (
          <WorkingPanel
            t={t}
            file={state.chosen.shown}
            percent={state.share * 100}
            onCancel={() =>
              state.back.name === "chosen"
                ? void ask(state.back)
                : steps.go(state.back)
            }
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
            earlierBytes={earlierBytes(state)}
            onBack={() => back(state)}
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
            earlierBytes={earlierBytes(state)}
            onGoSmaller={() => goal.by === "size" && goSmaller(goal, state)}
            onSetSize={() => {
              askForSize();
              askAgain(state);
            }}
            onBack={() => back(state)}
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
            earlierBytes={earlierBytes(state)}
            onBack={() => back(state)}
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
            t={t}
            file={state.chosen.shown}
            over={state.over}
            onFiles={choose}
          />
        );
      case "problem": {
        const [previous] = state.earlier ?? [];
        return (
          <ProblemPanel
            t={t}
            file={state.chosen.shown}
            problem={state.problem}
            current={
              previous && {
                bytes: bytesOf(previous),
                canDownload: previous.version !== null,
              }
            }
            onBack={() => back(state)}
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
            onStart={(goal) => void several.start(state, goal)}
            onFiles={choose}
            onBack={several.back(state)}
          />
        );
      case "several-working":
        return (
          <SeveralWorkingPanel
            locale={locale}
            items={state.items}
            goal={state.goal}
            progress={state.progress}
            onCancel={() => several.cancel(state)}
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
            onDownloadAll={() => several.downloadZip(state.items)}
            onRest={() => void several.start(state, state.goal)}
            onSetSize={() => {
              askForSize();
              several.askAgain(state);
            }}
            onBack={several.back(state)}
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
    <ToolPage
      tool={tool}
      ads={mayShowAds(state)}
      credits={<DecoderCredits t={t} />}
    >
      <ToolStage state={state.name} announcement={announcement()}>
        {panel()}
      </ToolStage>
    </ToolPage>
  );
}
