import { useRef } from "react";

import { Actions, Button } from "../../components/button";
import { NumberedSection, StatusSection } from "../../components/sheet-section";
import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import { goBack, remember, type Remembered } from "../shared/earlier";
import { FirstChoice, ProgressFigure } from "../shared/image-panels";
import { Caption } from "../shared/image-parts";
import { JobError } from "../shared/job-error";
import { moveTo, remove } from "../shared/order";
import { saveFile } from "../shared/save-file";
import { sortableText } from "../shared/sortable-list";
import { useSteps, type Step } from "../shared/use-steps";
import type { PagePick } from "./document";
import {
  addFiles,
  contentsOf,
  dropRefused,
  fileFrom,
  learn,
  lossesIn,
  mayPass,
  newName,
  noFiles,
  undoFile,
  wholeFiles,
  type FileList,
  type PdfFile,
  type Problem,
} from "./files";
import { accept, FilesPanel } from "./files-panel";
import { ResultPanel, type NewFile } from "./result-panel";
import { runAssemble, runInspect } from "./run";
import { mergeText } from "./text";

interface Files extends Remembered<Done> {
  name: "files";
  files: FileList;
}

/** The step in which the student decided what goes into the file. */
type Plan = Files;

interface Done extends Remembered<Done> {
  name: "done";
  from: Plan;
  made: NewFile;
}

type State =
  | { name: "empty" }
  | Files
  | { name: "working"; from: Plan; share: number }
  | { name: "problem"; from: Plan; problem: Problem }
  | Done;

const problemOf = (error: unknown): Problem =>
  error instanceof JobError ? error.code : "failed";

export function PdfMergeSplit({ tool }: { tool: ToolData }) {
  const { locale, text } = tool;
  const t = mergeText[locale];
  const sortable = sortableText[locale];
  const [state, steps] = useSteps<State>({ name: "empty" });
  const nextId = useRef(1);
  /** Files are opened one after another, so only one is in memory at a time. */
  const queue = useRef<Promise<void>>(Promise.resolve());

  /** Changes the files while they are on the page. */
  const change = (
    how: (files: FileList) => FileList,
    step: Step<State> = steps.current(),
  ) =>
    step.update((now) =>
      now.name === "files" ? { ...now, files: how(now.files) } : now,
    );

  function check(step: Step<State>, files: PdfFile[]) {
    for (const { id, file, problem } of files) {
      if (problem) continue;
      queue.current = queue.current.then(async () => {
        if (step.signal.aborted) return;
        let found: Pick<PdfFile, "info" | "problem">;
        try {
          found = await runInspect(file, step.signal);
        } catch (error) {
          found = { problem: problemOf(error) };
        }
        change((now) => learn(now, id, found), step);
      });
    }
  }

  function choose(chosen: File[]) {
    const files = chosen.map((file) => {
      nextId.current += 1;
      return fileFrom(file, nextId.current);
    });
    if (state.name === "files") {
      const none = state.files.list.items.length === 0;
      // After "none of the files can be merged", the student starts again.
      change((now) => addFiles(none ? { ...now, refused: [] } : now, files));
      check(steps.current(), files);
      return;
    }
    const step = steps.go({ name: "files", files: addFiles(noFiles, files) });
    check(step, files);
  }

  function tryAgain(id: number, file?: PdfFile) {
    if (!file) return;
    change((now) => dropRefused(now, id, true));
    check(steps.current(), [{ ...file, problem: undefined }]);
  }

  async function make(from: Plan) {
    const files = from.files.list.items;
    const picks: PagePick[] = wholeFiles(files);
    const step = steps.go({ name: "working", from, share: 0 });
    try {
      const blob = await runAssemble(
        files.map(({ file }) => file),
        picks,
        {
          signal: step.signal,
          onProgress: (share) => step.update({ name: "working", from, share }),
        },
      );
      const contents = contentsOf(files, picks);
      const made: NewFile = {
        blob,
        name: newName(contents[0].name, "merged", locale),
        pages: picks.length,
        contents,
        losses: lossesIn(files),
      };
      step.update({ name: "done", from, made, earlier: from.earlier });
    } catch (error) {
      step.update({ name: "problem", from, problem: problemOf(error) });
    }
  }

  const backTo = (earlier: Done | null) =>
    earlier ? () => void steps.go(earlier) : undefined;
  const backButton = (back?: () => void) =>
    back && (
      <Button variant="secondary" onClick={back}>
        {t.backToEarlier}
      </Button>
    );

  function panel() {
    switch (state.name) {
      case "empty":
        return (
          <NumberedSection title={t.files}>
            <FirstChoice
              t={t}
              icon="file"
              accept={accept}
              privacy={text.privacy ?? getMessages(locale).tool.privacy}
              onFiles={choose}
            />
          </NumberedSection>
        );
      case "files": {
        const { files } = state;
        return (
          <FilesPanel
            t={t}
            sortable={sortable}
            files={files}
            onMove={(from, to) =>
              change((now) => ({
                ...now,
                list: { ...now.list, items: moveTo(now.list.items, from, to) },
              }))
            }
            onRemove={(index) =>
              change((now) => ({
                ...now,
                list: remove(now.list, (_, at) => at === index),
              }))
            }
            onUndo={() => change(undoFile)}
            onDropRefused={(id) => change((now) => dropRefused(now, id))}
            onTryAgain={(id) =>
              tryAgain(
                id,
                files.refused.find((file) => file.id === id),
              )
            }
            onFiles={choose}
            onMerge={() => void make(state)}
            onBack={backTo(goBack(state.earlier))}
          />
        );
      }
      case "working":
        return (
          <StatusSection tone="working" title={t.working}>
            <ProgressFigure
              t={t}
              label={t.working}
              percent={state.share * 100}
              noGrid
            />
            <Caption>{t.keepOpen}</Caption>
            <Actions>
              <Button variant="secondary" onClick={() => steps.go(state.from)}>
                {t.cancel}
              </Button>
            </Actions>
          </StatusSection>
        );
      case "problem": {
        const { from, problem } = state;
        const { title, text: why } = t.problems[problem];
        const again = mayPass(problem);
        return (
          <StatusSection tone="danger" title={title}>
            <p>{why}</p>
            <Actions>
              {again && (
                <Button onClick={() => void make(from)}>{t.tryAgain}</Button>
              )}
              <Button
                variant={again ? "secondary" : "primary"}
                onClick={() => steps.go(from)}
              >
                {t.backToFiles}
              </Button>
              {backButton(backTo(goBack(from.earlier)))}
            </Actions>
            <Caption>{t.notMade}</Caption>
          </StatusSection>
        );
      }
      case "done": {
        const { made, from } = state;
        return (
          <ResultPanel
            t={t}
            file={made}
            onDownload={() => saveFile(made.blob, made.name)}
          >
            <Button
              variant="secondary"
              onClick={() => steps.go({ name: "empty" })}
            >
              {t.another}
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                steps.go({ ...from, earlier: remember(state, true) })
              }
            >
              {t.again}
            </Button>
            {backButton(backTo(goBack(state.earlier, state)))}
          </ResultPanel>
        );
      }
    }
  }

  function announcement(): string {
    if (state.name === "working") {
      // Every percent would never let a screen reader finish a sentence.
      const quarter = Math.floor(state.share * 4) * 25;
      return quarter > 0 && quarter < 100 ? t.progress(quarter) : "";
    }
    return state.name === "done"
      ? t.sizeNow(state.made.pages, formatBytes(state.made.blob.size))
      : "";
  }

  const ads =
    state.name === "empty" ||
    state.name === "done" ||
    (state.name === "files" && state.files.refused.length === 0);
  return (
    <ToolPage tool={tool} ads={ads}>
      <ToolStage state={state.name} announcement={announcement()}>
        {panel()}
      </ToolStage>
    </ToolPage>
  );
}
