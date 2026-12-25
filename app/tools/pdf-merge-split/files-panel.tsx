import type { ReactNode } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { FileName } from "../../components/file-name";
import { Icon } from "../../components/icon";
import { NumberedSection, StatusSection } from "../../components/sheet-section";
import { ltr } from "../../i18n/bidi";
import { formatBytes, formatSizes } from "../../site/format-bytes";
import { Caption } from "../shared/image-parts";
import { lookAlikes } from "../shared/look-alikes";
import {
  SortableList,
  UndoNote,
  type SortableText,
} from "../shared/sortable-list";
import {
  bytesIn,
  isChecking,
  lossesIn,
  mayPass,
  overLimit,
  pagesIn,
  type FileList,
  type LossPlaces,
  type PdfFile,
} from "./files";
import { pdfLimits } from "./limits";
import { writeRanges } from "./ranges";
import type { MergeText } from "./text";

/** Some phones give a PDF file no type, so the extension is here too. */
export const accept = "application/pdf,.pdf";

/** What the new file cannot take over, said before and after the work. */
export function LossNotes({
  t,
  title,
  losses,
  named,
}: {
  t: MergeText;
  title: string;
  losses: LossPlaces;
  /** Names the files by their numbers. Only when those are on the page. */
  named?: boolean;
}) {
  const found = (Object.keys(losses) as (keyof LossPlaces)[]).filter(
    (what) => losses[what].length > 0,
  );
  if (found.length === 0) return null;
  return (
    <div className="text-note desk:text-small">
      <p className="flex items-center gap-2 text-small font-bold text-warning desk:text-body">
        <Icon name="warning" small />
        {title}
      </p>
      <ul role="list">
        {found.map((what) => (
          <li key={what}>
            {t.losses[what]}{" "}
            {named && t.inFiles(writeRanges(losses[what]), losses[what].length)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Files that cannot be used, each with its reason and what helps. */
function RefusedFiles({
  t,
  files,
  alone,
  onDrop,
  onTryAgain,
}: {
  t: MergeText;
  files: PdfFile[];
  /** These files are all there is, so the title above is about them. */
  alone?: boolean;
  onDrop?: (id: number) => void;
  onTryAgain: (id: number) => void;
}) {
  return (
    <ul
      role="list"
      aria-label={t.refused}
      className="border-y-[1.5px] border-line"
    >
      {files.map(({ id, shown, problem }) => {
        if (!problem) return null;
        const { title, text } = t.problems[problem];
        const [size, limit] = formatSizes([shown.bytes, pdfLimits.bytes]);
        return (
          <li
            key={id}
            className="border-t-[1.5px] border-line py-2.5 first:border-t-0"
          >
            <div className="flex justify-between gap-3">
              <FileName name={shown.name} fit="row" />
              <bdi dir="ltr" className="shrink-0 text-small desk:text-body">
                {size}
              </bdi>
            </div>
            <p className="text-note desk:text-small">
              {!(alone && files.length === 1) && (
                <strong className="text-danger">{title}. </strong>
              )}
              {problem === "too-large" && t.limitIs(limit)} {text}
            </p>
            {(mayPass(problem) || onDrop) && (
              <div className="-ms-3 flex flex-wrap">
                {mayPass(problem) && (
                  <Button
                    variant="row"
                    aria-label={t.tryAgainName(shown.name)}
                    onClick={() => onTryAgain(id)}
                  >
                    {t.tryAgain}
                  </Button>
                )}
                {onDrop && (
                  <Button
                    variant="row"
                    aria-label={t.dropRefusedName(shown.name)}
                    onClick={() => onDrop(id)}
                  >
                    {t.dropRefused}
                  </Button>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function FilesPanel({
  t,
  sortable,
  files: { list, refused },
  onMove,
  onRemove,
  onUndo,
  onDropRefused,
  onTryAgain,
  onFiles,
  onMerge,
  onPages,
  edited,
  onBack,
}: {
  t: MergeText;
  sortable: SortableText;
  files: FileList;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  onUndo: () => void;
  onDropRefused: (id: number) => void;
  onTryAgain: (id: number) => void;
  onFiles: (files: File[]) => void;
  onMerge: () => void;
  /** Opens the step for single pages. */
  onPages: () => void;
  /** The student changed single pages before, and merging here ignores that. */
  edited: boolean;
  /** Only when there is an earlier result, which is not lost. */
  onBack?: () => void;
}) {
  const { items, removed } = list;
  const back = onBack && (
    <Button variant="secondary" onClick={onBack}>
      {t.backToEarlier}
    </Button>
  );

  if (items.length === 0 && removed.length === 0 && refused.length > 0) {
    const [only] = refused;
    const title =
      refused.length === 1 && only.problem
        ? t.problems[only.problem].title
        : t.noneUsable;
    return (
      <StatusSection tone="danger" title={title}>
        <RefusedFiles t={t} files={refused} alone onTryAgain={onTryAgain} />
        <Actions>
          <FileButton icon="file" accept={accept} multiple onFiles={onFiles}>
            {t.chooseOther}
          </FileButton>
          {back}
        </Actions>
        <Caption>{t.notMade}</Caption>
      </StatusSection>
    );
  }

  const names = items.map(({ shown }) => shown.name);
  const alike = lookAlikes(names);
  const checking = isChecking(items);
  const over = checking ? null : overLimit(items);
  const enough = items.length > 1;
  const [size, limit] = formatSizes([bytesIn(items), pdfLimits.bytes]);
  const lastOut = removed.at(-1)?.out[0]?.item.shown.name;

  let advice: ReactNode = null;
  if (over) {
    advice = (
      <p className="font-bold text-danger">
        {over === "bytes"
          ? t.overBytes(size, limit)
          : t.overPages(pagesIn(items), pdfLimits.pages)}
      </p>
    );
  } else if (!enough) {
    advice = <p>{t.needsTwo}</p>;
  } else if (!checking) {
    advice = (
      <>
        <LossNotes t={t} title={t.willChange} losses={lossesIn(items)} named />
        {edited && <p>{t.pagesKept}</p>}
      </>
    );
  }

  return (
    <NumberedSection title={t.order}>
      {enough && <Caption>{sortable.howTo}</Caption>}
      <div>
        {items.length > 0 && (
          <SortableList
            t={sortable}
            label={t.files}
            items={items}
            keyOf={({ id }) => id}
            nameOf={({ shown }) => shown.name}
            onMove={onMove}
            onRemove={onRemove}
            meta={({ info, shown }) => (
              <>
                {info ? t.pages(info.pages.length) : t.checking} ·{" "}
                {ltr(formatBytes(shown.bytes))}
              </>
            )}
          >
            {({ shown }) => (
              <FileName
                name={shown.name}
                fit={alike.has(shown.name) ? "whole" : "short"}
              />
            )}
          </SortableList>
        )}
        <UndoNote
          t={sortable}
          count={removed.length}
          onUndo={onUndo}
          text={
            lastOut && (
              <span className="flex gap-2">
                {t.removed} <FileName name={lastOut} fit="line" />
              </span>
            )
          }
        />
        {refused.length > 0 && (
          <div className="pt-3">
            <p role="status" className="font-bold text-danger">
              {t.refused}
            </p>
            <RefusedFiles
              t={t}
              files={refused}
              onDrop={onDropRefused}
              onTryAgain={onTryAgain}
            />
          </div>
        )}
        <div role="status" className="*:pt-3">
          {advice}
        </div>
      </div>
      <Actions>
        {enough && !over && (
          <Button
            aria-disabled={checking || undefined}
            onClick={() => {
              if (!checking) onMerge();
            }}
          >
            {checking ? t.checkingAll : t.merge(items.length)}
          </Button>
        )}
        {items.length === 1 && !over && !checking && (
          <Button onClick={onPages}>{t.choosePages}</Button>
        )}
        <FileButton
          variant={items.length > 0 ? "secondary" : "primary"}
          icon="plus"
          accept={accept}
          multiple
          onFiles={onFiles}
        >
          {t.add}
        </FileButton>
        {enough && !over && !checking && (
          <Button variant="secondary" onClick={onPages}>
            {t.choosePages}
          </Button>
        )}
        {back}
      </Actions>
    </NumberedSection>
  );
}
