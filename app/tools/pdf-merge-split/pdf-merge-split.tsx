import { useCallback, useRef, useState } from "react";

import { Actions, Button } from "../../components/button";
import { FileName } from "../../components/file-name";
import { NumberedSection, StatusSection } from "../../components/sheet-section";
import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import { LicenseLink } from "../shared/credits-link";
import { goBack, remember, type Remembered } from "../shared/earlier";
import { FirstChoice, ProgressFigure } from "../shared/image-panels";
import { Caption } from "../shared/image-parts";
import { JobError } from "../shared/job-error";
import { keep, moveTo, remove, undo } from "../shared/order";
import { saveFile } from "../shared/save-file";
import { sortableText } from "../shared/sortable-list";
import {
  addItems,
  dropRefused,
  emptyList,
  learn,
  undoItem,
  unknownIn,
} from "../shared/usable-list";
import { useSteps, type Step } from "../shared/use-steps";
import { createQueue } from "../shared/queue";
import {
  contentsOf,
  fileFrom,
  lossesIn,
  mayPass,
  newName,
  wholeFiles,
  type FileList,
  type PdfFile,
  type Problem,
} from "./files";
import { accept, FilesPanel } from "./files-panel";
import {
  isEdited,
  pagesFor,
  picksFrom,
  turnPage,
  type PageList,
} from "./pages";
import { PagesPanel } from "./pages-panel";
import { ResultPanel, type NewFile } from "./result-panel";
import { runAssemble, runInspect } from "./run";
import { mergeText } from "./text";

interface Files extends Remembered<Done> {
  name: "files";
  files: FileList;
  /** What the student did in the next step before coming back. */
  pages?: PagesOfFiles;
}

interface PagesOfFiles {
  pages: PageList;
  /** The files that these pages came from. */
  files: PdfFile[];
}

interface Pages extends Remembered<Done>, PagesOfFiles {
  name: "pages";
  /** The step before, to go back to. */
  list: FileList;
}

/** The step in which the student decided what goes into the file. */
type Plan = Files | Pages;

interface Done extends Remembered<Done> {
  name: "done";
  from: Plan;
  made: NewFile;
}

type State =
  | { name: "empty" }
  | Files
  | Pages
  | { name: "working"; from: Plan; share: number }
  | {
      name: "problem";
      from: Plan;
      problem: Problem;
      /** The file that did not work. It is no longer part of the plan. */
      file?: PdfFile;
    }
  | Done;

/** The files without one that does not work, and with all changes to the pages. */
function without(from: Plan, { id }: PdfFile, problem: Problem): Files {
  // Its content may be another one now, so a new try has to open it again.
  const found = { problem, info: undefined };
  return from.name === "files"
    ? { ...from, files: learn(from.files, id, found) }
    : {
        name: "files",
        files: learn(from.list, id, found),
        pages: { files: from.files, pages: from.pages },
        earlier: from.earlier,
      };
}

const problemOf = (error: unknown): Problem =>
  error instanceof JobError ? error.code : "failed";

export function PdfMergeSplit({ tool }: { tool: ToolData }) {
  const { locale, text } = tool;
  const t = mergeText[locale];
  const sortable = sortableText[locale];
  const [state, steps] = useSteps<State>({ name: "empty" });
  const nextId = useRef(1);
  /** Files are opened one after another, so only one is in memory at a time. */
  const [queue] = useState(createQueue);

  /** Changes the files while they are on the page. */
  const change = (
    how: (files: FileList) => FileList,
    step: Step<State> = steps.current(),
  ) =>
    step.update((now) =>
      now.name === "files" ? { ...now, files: how(now.files) } : now,
    );

  const changePages = useCallback(
    (how: (pages: PageList) => PageList) =>
      steps
        .current()
        .update((now) =>
          now.name === "pages" ? { ...now, pages: how(now.pages) } : now,
        ),
    [steps],
  );
  const turn = useCallback(
    (id: number) => changePages((pages) => turnPage(pages, id)),
    [changePages],
  );

  function check(step: Step<State>, files: PdfFile[]) {
    for (const { id, file, problem } of files) {
      if (problem) continue;
      const { signal } = step;
      queue(signal, () => runInspect(file, signal)).then(
        (found) => change((now) => learn(now, id, found), step),
        (error) =>
          change((now) => learn(now, id, { problem: problemOf(error) }), step),
      );
    }
  }

  /** Every way back to a step that the student had before goes through here. */
  function open(from: Plan) {
    const step = steps.go(from);
    if (from.name === "files") check(step, unknownIn(from.files));
  }

  function choose(chosen: File[]) {
    const files = chosen.map((file) => {
      nextId.current += 1;
      return fileFrom(file, nextId.current);
    });
    if (state.name === "files") {
      const none = state.files.list.items.length === 0;
      // After "none of the files can be merged", the student starts again.
      change((now) => addItems(none ? { ...now, refused: [] } : now, files));
      check(steps.current(), files);
      return;
    }
    const step = steps.go({
      name: "files",
      files: addItems(emptyList<PdfFile>(), files),
    });
    check(step, files);
  }

  function tryAgain(id: number, file?: PdfFile) {
    if (!file) return;
    change((now) => dropRefused(now, id, true));
    check(steps.current(), [{ ...file, problem: undefined }]);
  }

  async function make(from: Plan) {
    const whole = from.name === "files";
    const { files, picks } = whole
      ? {
          files: from.files.list.items,
          picks: wholeFiles(from.files.list.items),
        }
      : picksFrom(from.files, from.pages);
    const step = steps.go({ name: "working", from, share: 0 });
    try {
      const result = await runAssemble(
        files.map(({ file }) => file),
        picks,
        {
          signal: step.signal,
          onProgress: (share) => step.update({ name: "working", from, share }),
        },
      );
      if ("problem" in result) {
        const { problem } = result;
        const file = files[result.file];
        const rest = without(from, file, problem);
        step.update({ name: "problem", from: rest, problem, file });
        return;
      }
      const contents = contentsOf(files, picks);
      const made: NewFile = {
        blob: result.made,
        name: newName(
          contents[0].name,
          files.length > 1 ? "merged" : "pages",
          locale,
        ),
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
            onUndo={() => change(undoItem)}
            onDropRefused={(id) => change((now) => dropRefused(now, id))}
            onTryAgain={(id) =>
              tryAgain(
                id,
                files.refused.find((file) => file.id === id),
              )
            }
            onFiles={choose}
            onMerge={() => void make(state)}
            onPages={() =>
              steps.go({
                name: "pages",
                list: files,
                files: files.list.items,
                pages: pagesFor(files.list.items, state.pages),
                earlier: state.earlier,
              })
            }
            edited={
              state.pages !== undefined &&
              isEdited(state.pages.pages, state.pages.files)
            }
            onBack={backTo(goBack(state.earlier))}
          />
        );
      }
      case "pages": {
        const { files, pages, list, earlier } = state;
        return (
          <PagesPanel
            t={t}
            sortable={sortable}
            files={files}
            pages={pages}
            onMove={(from, to) =>
              changePages((now) => ({
                ...now,
                items: moveTo(now.items, from, to),
              }))
            }
            onRemove={(index) =>
              changePages((now) => remove(now, (_, at) => at === index))
            }
            onKeep={(places) => changePages((now) => keep(now, places))}
            onTurn={turn}
            onUndo={() => changePages(undo)}
            onMake={() => void make(state)}
            onFiles={() =>
              open({
                name: "files",
                files: list,
                pages: { files, pages },
                earlier,
              })
            }
            onBack={backTo(goBack(earlier))}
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
              <Button variant="secondary" onClick={() => open(state.from)}>
                {t.cancel}
              </Button>
            </Actions>
          </StatusSection>
        );
      case "problem": {
        const { from, problem, file } = state;
        const { title, text: why } = t.problems[problem];
        // Without the file, "try again" would mean another result.
        const again = !file && mayPass(problem);
        return (
          <StatusSection tone="danger" title={title}>
            {file && <FileName name={file.shown.name} />}
            <p>{why}</p>
            <Actions>
              {again && (
                <Button onClick={() => void make(from)}>{t.tryAgain}</Button>
              )}
              <Button
                variant={again ? "secondary" : "primary"}
                onClick={() => open(from)}
              >
                {from.name === "files" ? t.backToFiles : t.backToPages}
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
              {from.name === "files" ? t.another : t.anotherPages}
            </Button>
            <Button
              variant="secondary"
              onClick={() => open({ ...from, earlier: remember(state, true) })}
            >
              {from.name === "files" ? t.again : t.againPages}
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
    state.name === "pages" ||
    state.name === "done" ||
    (state.name === "files" && state.files.refused.length === 0);
  return (
    <ToolPage
      tool={tool}
      ads={ads}
      credits={
        <>
          {t.credits} <LicenseLink file="pdf-tools" label={t.license} />
        </>
      }
    >
      <ToolStage state={state.name} announcement={announcement()}>
        {panel()}
      </ToolStage>
    </ToolPage>
  );
}
