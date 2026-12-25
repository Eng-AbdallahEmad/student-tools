import { useEffect, useRef } from "react";

import { Actions, Button } from "../../components/button";
import { FileName } from "../../components/file-name";
import { NumberedSection, StatusSection } from "../../components/sheet-section";
import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes, formatSizes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import { problemFrom } from "../shared/batch";
import { BlobImage } from "../shared/blob-image";
import { goBack, remember, type Remembered } from "../shared/earlier";
import { editedName } from "../shared/file-names";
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
  FirstChoice,
  ProblemPanel,
  ProgressFigure,
  TooLargePanel,
  WorkingPanel,
} from "../shared/image-panels";
import {
  BeforeAfter,
  Caption,
  ChangeNotes,
  FileLine,
} from "../shared/image-parts";
import { typeName } from "../shared/image-info";
import { JobError } from "../shared/job-error";
import type { OverLimit } from "../shared/limits";
import { saveVersion } from "../shared/several";
import { useSteps } from "../shared/use-steps";
import { CropEditor, firstCut, type Cut } from "./crop-editor";
import type { Frame, Size } from "./frame";
import { runCrop } from "./run";
import { cropText } from "./text";

/** An image that is open in the editor. */
interface Opened {
  chosen: Chosen;
  preview: Blob;
  original: Size;
  onlyFirst: boolean;
}

interface Done extends Remembered<Done> {
  name: "done";
  opened: Opened;
  cut: Cut;
  version: Version;
}

interface Editing extends Remembered<Done> {
  name: "editing";
  opened: Opened;
  cut: Cut;
}

type State =
  | { name: "empty" }
  | { name: "opening"; chosen: Chosen; share: number }
  | Editing
  | { name: "working"; from: Editing; share: number }
  | Done
  | { name: "too-large"; chosen: Chosen; over: OverLimit }
  | {
      name: "problem";
      chosen: Chosen;
      problem: Problem;
      tryAgain?: () => void;
      /** The editor as it was, when the problem came after it. */
      back?: Editing;
    };

const nameOf = (name: string, { type }: Pick<Version, "type">) =>
  editedName(name, type, "cropped");

const problemOf = (error: unknown): Problem =>
  error instanceof JobError ? error.code : "failed";

export function ImageCrop({ tool }: { tool: ToolData }) {
  const { locale, text } = tool;
  const t = cropText[locale];
  const [state, steps] = useSteps<State>({ name: "empty" });

  async function open(files: File[]) {
    const [file] = files;
    const chosen = chosenFrom(file);
    const step = steps.go({ name: "opening", chosen, share: 0 });
    const check = await chosen.check;
    const refused = problemFrom(file.size, check);
    if (refused?.name === "too-large") {
      step.update({ name: "too-large", chosen, over: refused.over });
      return;
    }
    const stop = (problem: Problem) =>
      step.update({
        name: "problem",
        chosen,
        problem,
        tryAgain: mayPass(problem) ? () => void open(files) : undefined,
      });
    if (!check.ok) {
      stop(check.problem);
      return;
    }
    try {
      const { blob: preview, original } = await runCrop(
        { file, info: check.info, cut: null },
        {
          signal: step.signal,
          onProgress: (share) =>
            step.update({ name: "opening", chosen, share }),
        },
      );
      const opened = {
        chosen,
        preview,
        original,
        onlyFirst: files.length > 1,
      };
      step.update({ name: "editing", opened, cut: firstCut });
    } catch (error) {
      stop(problemOf(error));
    }
  }

  async function crop(editing: Editing, cut: Cut & { frame: Frame }) {
    const from = { ...editing, cut };
    const { opened, earlier } = from;
    const { chosen } = opened;
    const step = steps.go({ name: "working", from, share: 0 });
    try {
      const check = await chosen.check;
      if (!check.ok) throw new JobError("failed");
      const image = await runCrop(
        { file: chosen.file, info: check.info, cut },
        {
          signal: step.signal,
          onProgress: (share) => step.update({ name: "working", from, share }),
        },
      );
      const version = withChanges(typeName(check.info), image);
      step.update({ name: "done", opened, cut, version, earlier });
    } catch (error) {
      const problem = problemOf(error);
      step.update({
        name: "problem",
        chosen,
        problem,
        tryAgain: mayPass(problem) ? () => void crop(from, cut) : undefined,
        back: from,
      });
    }
  }

  /** The button that leads to the result before this one. */
  function backButton(earlier: Done | null) {
    return (
      earlier && (
        <Button variant="secondary" onClick={() => steps.go(earlier)}>
          {t.backToEarlier}
        </Button>
      )
    );
  }

  // The editor needs the whole height of a phone. Everything it has fits there
  // once its title is at the top.
  const editor = useRef<HTMLDivElement>(null);
  const { name } = state;
  useEffect(() => {
    if (name === "editing" && window.innerWidth < 900) {
      editor.current?.scrollIntoView({ block: "start" });
    } else if (name === "working" || name === "done") {
      window.scrollTo({ top: 0 });
    }
  }, [name]);

  function panel() {
    switch (state.name) {
      case "empty":
        return (
          <NumberedSection number={1} title={t.image}>
            <FirstChoice
              t={t}
              label={t.chooseOne}
              drop={t.dropOne}
              multiple={false}
              privacy={text.privacy ?? getMessages(locale).tool.privacy}
              onFiles={(files) => void open(files)}
            />
          </NumberedSection>
        );
      case "opening": {
        const { name: fileName, bytes } = state.chosen.shown;
        return (
          <StatusSection tone="working" title={t.opening}>
            <FileLine name={fileName} size={formatBytes(bytes)} />
            <ProgressFigure
              t={t}
              label={t.opening}
              percent={state.share * 100}
            />
            <Actions>
              <Button
                variant="secondary"
                onClick={() => steps.go({ name: "empty" })}
              >
                {t.cancel}
              </Button>
            </Actions>
          </StatusSection>
        );
      }
      case "editing": {
        const earlier = goBack(state.earlier);
        return (
          <CropEditor
            t={t}
            preview={state.opened.preview}
            original={state.opened.original}
            onlyFirst={state.opened.onlyFirst}
            cut={state.cut}
            onCrop={(cut) => void crop(state, cut)}
            onFiles={(files) => void open(files)}
            onBack={earlier ? () => steps.go(earlier) : undefined}
          />
        );
      }
      case "working":
        return (
          <WorkingPanel
            t={t}
            file={state.from.opened.chosen.shown}
            percent={state.share * 100}
            onCancel={() => steps.go(state.from)}
          />
        );
      case "done": {
        const { opened, cut, version } = state;
        const { shown } = opened.chosen;
        const [before, after] = formatSizes([shown.bytes, version.bytes]);
        const { width, height } = version;
        const { type, capped, whitened } = version.changes;
        // The more there is to say, the smaller the picture, so the download
        // stays on the first screen of a phone.
        const pictureHeight = capped
          ? "h-10"
          : type || whitened
            ? "h-24"
            : "h-36";
        return (
          <StatusSection tone={capped ? "warning" : "success"} title={t.done}>
            <FileName name={shown.name} />
            <BlobImage
              blob={version.blob}
              alt={t.resultAlt}
              width={width}
              height={height}
              className={`${pictureHeight} w-auto max-w-full justify-self-start border-2 border-line object-contain desk:h-60`}
            />
            <BeforeAfter
              t={t}
              original={`${opened.original.width}×${opened.original.height}`}
              result={`${width}×${height}`}
            />
            <ChangeNotes t={t} changes={{ type, capped, whitened }} />
            <Actions>
              <Button
                icon="download"
                onClick={() => saveVersion(opened.chosen, version, nameOf)}
              >
                {t.download}
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  steps.go({
                    name: "editing",
                    opened,
                    cut,
                    earlier: remember(state, true),
                  })
                }
              >
                {t.again}
              </Button>
              {backButton(goBack(state.earlier, state))}
              <Button
                variant="secondary"
                onClick={() => steps.go({ name: "empty" })}
              >
                {t.another}
              </Button>
            </Actions>
            <Caption>
              {t.fileSize(before, after)} {t.unchanged}
            </Caption>
          </StatusSection>
        );
      }
      case "too-large":
        return (
          <TooLargePanel
            t={t}
            file={state.chosen.shown}
            over={state.over}
            multiple={false}
            onFiles={(files) => void open(files)}
          />
        );
      case "problem": {
        const { back } = state;
        return (
          <ProblemPanel
            t={t}
            file={state.chosen.shown}
            problem={state.problem}
            multiple={false}
            onTryAgain={state.tryAgain}
            onFiles={(files) => void open(files)}
          >
            {back && (
              <Button variant="secondary" onClick={() => steps.go(back)}>
                {t.again}
              </Button>
            )}
            {backButton(goBack(back?.earlier))}
          </ProblemPanel>
        );
      }
    }
  }

  const announcement =
    state.name === "done"
      ? t.sizeNow(formatBytes(state.version.bytes))
      : state.name === "working" && state.share >= 0.5
        ? t.progress(50)
        : "";
  const ads = ["empty", "editing", "done"].includes(state.name);
  return (
    <ToolPage tool={tool} ads={ads} credits={<DecoderCredits t={t} />}>
      <ToolStage state={state.name} announcement={announcement}>
        <div ref={editor} className="desk:*:first:border-t-0">
          {panel()}
        </div>
      </ToolStage>
    </ToolPage>
  );
}
