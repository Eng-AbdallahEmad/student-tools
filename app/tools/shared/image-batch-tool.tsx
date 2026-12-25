import type { ReactNode } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { FileName } from "../../components/file-name";
import {
  NumberedSection,
  StatusSection,
  type Tone,
} from "../../components/sheet-section";
import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import {
  isReady,
  summaryOf,
  type BatchItem,
  type Finished,
  type NameOf,
  type Work,
} from "./batch";
import {
  ChosenImages,
  headOf,
  readyBytes,
  SeveralResultPanel,
  SeveralWorkingPanel,
  totalBytes,
  type Describe,
} from "./batch-panels";
import {
  FirstChoice,
  ProblemPanel,
  TooLargePanel,
  WorkingPanel,
} from "./image-panels";
import { accept as usualTypes, Caption, FileLine } from "./image-parts";
import type { FileCheck } from "./image-info";
import type { ImageText } from "./image-text";
import {
  itemSaver,
  severalSteps,
  showsProblem,
  type SeveralState,
} from "./several";
import { useSteps } from "./use-steps";

// A tool that asks one question and then does the same with one image or with
// several. The tool gives the question, the work and what a result looks like.

/** Words that only this kind of tool needs. */
export interface BatchToolText extends ImageText {
  /** A button that opens the question again for the same images. */
  again: string;
}

/** What the tool never changes, so it is made once, outside the component. */
export interface BatchToolSpec<Goal, Done extends Finished> {
  work: Work<Goal, Done>;
  nameOf: NameOf;
  zipName: string;
  save: ReturnType<typeof itemSaver>;
  /** The file types that the tool opens. */
  accept?: string;
  check?: (file: Blob) => Promise<FileCheck>;
}

export const batchToolSpec = <Goal, Done extends Finished>(
  spec: Omit<BatchToolSpec<Goal, Done>, "save">,
): BatchToolSpec<Goal, Done> => ({ ...spec, save: itemSaver(spec.nameOf) });

interface Look {
  tone: Tone;
  title: string;
  children: ReactNode;
}

export function ImageBatchTool<Goal, Done extends Finished>({
  tool,
  t,
  spec,
  describe,
  goal,
  onMissing,
  question,
  advice,
  one,
  several: summary,
  credits,
}: {
  tool: ToolData;
  t: BatchToolText;
  spec: BatchToolSpec<Goal, Done>;
  describe: Describe<Goal, Done>;
  /** Null while the answer is not complete. */
  goal: Goal | null;
  /** The student wants to start without a complete answer. */
  onMissing?: () => void;
  question: (items: BatchItem<Done>[]) => ReactNode;
  /** What the student should know before the work starts. */
  advice?: (items: BatchItem<Done>[]) => ReactNode;
  /** The result for one image. */
  one: (state: Done, item: BatchItem<Done>, goal: Goal) => Look;
  /** The result for several images, above the buttons. */
  several: (
    items: BatchItem<Done>[],
    goal: Goal,
  ) => { warning?: boolean; children: ReactNode };
  /** Whose work the tool uses, at the end of the page. */
  credits?: ReactNode;
}) {
  const { locale, text } = tool;
  const { accept = usualTypes, save } = spec;
  type State = { name: "empty" } | SeveralState<Goal, Done>;
  const [state, steps] = useSteps<State>({ name: "empty" });
  const several = severalSteps<State, Goal, Done>({ steps, ...spec });
  const another = () => void steps.go({ name: "empty" });

  /** The panel for one image that has a problem. Null when it has none. */
  function problemPanel(from: SeveralState<Goal, Done>): ReactNode {
    const [item] = from.items;
    const { state: itemState, shown } = item;
    const files = { accept, onFiles: several.choose };
    if (itemState.name === "too-large") {
      return (
        <TooLargePanel t={t} file={shown} over={itemState.over} {...files} />
      );
    }
    const stopped = "stopped" in from ? from.stopped : null;
    const problem =
      stopped ?? (itemState.name === "problem" ? itemState.problem : null);
    if (problem === null) return null;
    const again =
      problem !== "unsupported" && summaryOf(from.items).rest > 0
        ? () =>
            "goal" in from
              ? void several.start(from, from.goal)
              : several.choose([item.file])
        : undefined;
    const back = several.back(from.previous);
    return (
      <ProblemPanel
        t={t}
        file={shown}
        problem={problem}
        onTryAgain={again}
        {...files}
      >
        {back && (
          <Button variant="secondary" onClick={back}>
            {t.backToEarlier}
          </Button>
        )}
      </ProblemPanel>
    );
  }

  function panel(): { kind: string; node: ReactNode } {
    if (state.name === "empty") {
      return {
        kind: "empty",
        node: (
          <>
            {question([])}
            <NumberedSection number={2} title={t.images}>
              <FirstChoice
                t={t}
                accept={accept}
                privacy={text.privacy ?? getMessages(locale).tool.privacy}
                onFiles={several.choose}
              />
            </NumberedSection>
          </>
        ),
      };
    }

    const { items } = state;
    const single = items.length === 1;
    const [item] = items;

    if (state.name === "several-working") {
      const { progress } = state;
      return {
        kind: "working",
        node: single ? (
          <WorkingPanel
            t={t}
            file={item.shown}
            percent={progress.share * 100}
            onCancel={several.cancel}
          />
        ) : (
          <SeveralWorkingPanel
            t={t}
            items={items}
            goal={state.goal}
            describe={describe}
            progress={progress}
            onCancel={several.cancel}
            onDownload={save}
          />
        ),
      };
    }

    const problem = single && problemPanel(state);
    if (problem) return { kind: "problem", node: problem };
    const back = several.back(state.previous);
    const backButton = back && (
      <Button variant="secondary" onClick={back}>
        {t.backToEarlier}
      </Button>
    );

    if (state.name === "several-chosen") {
      const start = () =>
        goal === null ? onMissing?.() : void several.start(state, goal);
      const totalSize = formatBytes(totalBytes(items));
      return {
        kind: "chosen",
        node: (
          <>
            {question(items)}
            {single ? (
              <NumberedSection number={2} title={t.image}>
                <FileLine name={item.shown.name} size={totalSize} oneLine />
                {advice?.(items)}
                <Actions>
                  <Button onClick={start}>{t.run}</Button>
                  <FileButton
                    variant="secondary"
                    accept={accept}
                    multiple
                    onFiles={several.choose}
                  >
                    {t.change}
                  </FileButton>
                  {backButton}
                </Actions>
              </NumberedSection>
            ) : (
              <ChosenImages
                t={t}
                number={2}
                items={items}
                totalSize={totalSize}
                accept={accept}
                onStart={start}
                onFiles={several.choose}
                onBack={back}
              >
                {advice?.(items)}
              </ChosenImages>
            )}
          </>
        ),
      };
    }

    const again = (
      <Button variant="secondary" onClick={() => several.askAgain(state)}>
        {t.again}
      </Button>
    );
    if (single && isReady(item)) {
      const { tone, title, children } = one(
        item.state as Done,
        item,
        state.goal,
      );
      const hasFile = "version" in item.state;
      return {
        kind: "done",
        node: (
          <StatusSection tone={tone} title={title}>
            <FileName name={item.shown.name} />
            {children}
            <Actions>
              {hasFile && (
                <Button icon="download" onClick={() => save(item)}>
                  {t.download}
                </Button>
              )}
              {hasFile && again}
              <Button
                variant={hasFile ? "secondary" : "primary"}
                onClick={another}
              >
                {t.another}
              </Button>
              {!hasFile && again}
            </Actions>
            <Caption>{t.unchanged}</Caption>
          </StatusSection>
        ),
      };
    }
    const { warning, children } = summary(items, state.goal);
    const counts = summaryOf(items);
    return {
      kind: "done",
      node: (
        <SeveralResultPanel
          t={t}
          head={headOf(t, counts, state.stopped, warning)}
          items={items}
          goal={state.goal}
          describe={describe}
          stopped={state.stopped}
          action={counts.ready > 0 && again}
          onDownload={save}
          onDownloadAll={() => several.downloadZip(items)}
          onRest={() => void several.start(state, state.goal)}
          onBack={counts.ready === counts.total ? undefined : back}
          onAnother={another}
        >
          {children}
        </SeveralResultPanel>
      ),
    };
  }

  function announcement(): string {
    if (state.name === "several-working") {
      // Every percent would never let a screen reader finish a sentence.
      const quarter = Math.floor(state.progress.share * 4) * 25;
      return quarter > 0 && quarter < 100 ? t.progress(quarter) : "";
    }
    return state.name === "several-done" && state.items.some(isReady)
      ? t.sizeNow(readyBytes(state.items))
      : "";
  }

  const { kind, node } = panel();
  const ads =
    state.name === "empty" || (kind !== "working" && !showsProblem(state));
  return (
    <ToolPage tool={tool} ads={ads} credits={credits}>
      <ToolStage state={kind} announcement={announcement()}>
        {node}
      </ToolStage>
    </ToolPage>
  );
}
