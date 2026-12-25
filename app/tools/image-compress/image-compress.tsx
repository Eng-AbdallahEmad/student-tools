import { useEffect, useRef, useState } from "react";

import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import { compressedName, readableName } from "../shared/file-names";
import {
  checkImage,
  type FileCheck,
  type ImageType,
} from "../shared/image-info";
import { JobError } from "../shared/job-error";
import { saveFile } from "../shared/save-file";
import type { Compressed } from "./engine";
import { firstAnswer, type Goal, type SizeAnswer } from "./goal";
import { maxInputBytes, maxPixels } from "./limits";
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
  type Changes,
  type OverLimit,
} from "./panels";
import { runCompress } from "./run";
import { compressText, type Problem } from "./text";

/** A chosen file, and what its first bytes say about it. */
interface Chosen {
  file: File;
  shown: { name: string; bytes: number };
  check: Promise<FileCheck>;
}

/** A smaller copy, with what else is different about it. */
type Version = Compressed & { changes: Changes };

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
    };

function overLimit(file: File, check: FileCheck): OverLimit | null {
  if (maxInputBytes !== null && file.size > maxInputBytes) {
    return { by: "bytes", limit: maxInputBytes };
  }
  if (check.ok && maxPixels !== null) {
    const { width, height } = check.info;
    if (width * height > maxPixels) {
      return { by: "pixels", limit: maxPixels, width, height };
    }
  }
  return null;
}

/** The reasons for which the same file may work the next time. */
const mayPass = (problem: Problem) =>
  ["load", "stuck", "failed", "unreadable"].includes(problem);

function changesOf(
  from: ImageType,
  { type, width, height, original }: Compressed,
): Changes {
  return {
    type:
      from === type
        ? undefined
        : { from: from.toUpperCase(), to: type.toUpperCase() },
    dimensions:
      width === original.width
        ? undefined
        : { now: [width, height], before: [original.width, original.height] },
  };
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

  async function choose([file]: File[]) {
    const signal = newJob();
    const chosen: Chosen = {
      file,
      shown: { name: readableName(file.name), bytes: file.size },
      check: checkImage(file),
    };
    // A file from a cloud app can take a while to read, so show it at once.
    setState({ name: "chosen", chosen });
    const problem = await findProblem(chosen);
    if (problem && !signal.aborted) setState(problem);
  }

  async function findProblem(chosen: Chosen): Promise<State | null> {
    const check = await chosen.check;
    const over = overLimit(chosen.file, check);
    if (over) return { name: "too-large", chosen, over };
    if (check.ok) return null;
    return {
      name: "problem",
      chosen,
      problem: check.problem,
      tryAgain: mayPass(check.problem)
        ? () => void choose([chosen.file])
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
      const changes = changesOf(check.info.type, version);
      show(finish({ ...version, changes }, parts));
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
    if (goal.by === "size" && chosen.file.size < goal.bytes) {
      setState({ name: "kept", chosen, goal, version: null });
      return;
    }
    void work(chosen, goal, {
      back: { name: "chosen", chosen },
      finish: (version) => {
        if (version.bytes >= chosen.file.size) {
          return { name: "kept", chosen, goal, version: null };
        }
        return goal.by === "size" && version.bytes >= goal.bytes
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

  const download = (chosen: Chosen, { blob, type }: Compressed) =>
    saveFile(blob, compressedName(chosen.file.name, type));
  const another = () => setState({ name: "empty" });
  const onFiles = (files: File[]) => void choose(files);

  function panel() {
    switch (state.name) {
      case "empty":
        return (
          <EmptyPanel
            locale={locale}
            privacy={text.privacy ?? getMessages(locale).tool.privacy}
            answer={answer}
            onAnswer={setAnswer}
            onFiles={onFiles}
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
            onFiles={onFiles}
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
            onFiles={onFiles}
          />
        );
      case "problem":
        return (
          <ProblemPanel
            locale={locale}
            file={state.chosen.shown}
            problem={state.problem}
            onTryAgain={state.tryAgain}
            onFiles={onFiles}
          />
        );
    }
  }

  function announcement(): string {
    switch (state.name) {
      case "working": {
        // Every percent would never let a screen reader finish a sentence.
        const quarter = Math.floor(state.share * 4) * 25;
        return quarter > 0 && quarter < 100 ? t.progress(quarter) : "";
      }
      case "done":
      case "missed":
      case "less-clear":
        return t.sizeNow(formatBytes(state.version.bytes));
      default:
        return "";
    }
  }

  const waitingOrError = ["working", "too-large", "problem"];
  return (
    <ToolPage tool={tool} ads={!waitingOrError.includes(state.name)}>
      <ToolStage state={state.name} announcement={announcement()}>
        {panel()}
      </ToolStage>
    </ToolPage>
  );
}
