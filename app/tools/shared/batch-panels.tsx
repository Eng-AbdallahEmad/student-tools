import { memo, useRef, useState, type ReactNode } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { FileName, phoneStem } from "../../components/file-name";
import {
  NumberedSection,
  StatusSection,
  type Tone,
} from "../../components/sheet-section";
import { ltr } from "../../i18n/bidi";
import { formatBytes, formatSizes } from "../../site/format-bytes";
import {
  canRun,
  isReady,
  summaryOf,
  type BatchItem,
  type BatchProgress,
  type BatchSummary,
  type Finished,
} from "./batch";
import type { Problem } from "./image-file";
import { ProgressFigure } from "./image-panels";
import {
  accept as usualTypes,
  Caption,
  megapixels,
  Size,
  type FilesHandler,
} from "./image-parts";
import type { ImageText } from "./image-text";

// The panels for several images. The main button always stands above the list,
// because the list has no end.

type Download = (item: BatchItem) => void;

/** What a tool adds to the row of an image that is ready. */
export interface RowInfo {
  /** A fact beside the new type and dimensions. */
  fact?: string;
  /** Something that the student should know, such as a missed target. */
  note?: { look: string; text: string };
  /** A size that the new size must never look equal to. */
  limitBytes?: number;
}

export type Describe<Goal, Done extends Finished> = (
  state: Done,
  goal: Goal,
) => RowInfo;

/** The reason in the row of an image that did not work. */
function problemOf(t: ImageText, { shown, state }: BatchItem) {
  if (state.name === "problem") return t.problems[state.problem];
  if (state.name !== "too-large") return null;
  const { over } = state;
  if (over.by === "bytes") {
    const [, limit] = formatSizes([shown.bytes, over.limit]);
    return { title: t.tooLarge, text: `${t.limitIs} ${ltr(limit)}.` };
  }
  const { width, height, limit } = over;
  const size = megapixels(width * height, Math.ceil);
  return {
    title: t.tooManyPixels,
    text: `${t.dimensionsAre(width, height, size)} ${t.limitIs} ${t.megapixels(megapixels(limit, Math.floor))}.`,
  };
}

interface RowProps<Goal, Done extends Finished> {
  t: ImageText;
  item: BatchItem<Done>;
  goal?: Goal;
  describe?: Describe<Goal, Done>;
  /** What a waiting image is called in this step. */
  idle?: string;
  wholeName: boolean;
  onDownload?: Download;
}

function Row<Goal, Done extends Finished>({
  t,
  item,
  goal,
  describe,
  idle,
  wholeName,
  onDownload,
}: RowProps<Goal, Done>) {
  const { shown, state } = item;
  const version = "version" in state ? state.version : null;
  const { fact, note, limitBytes }: RowInfo =
    describe && goal !== undefined && isReady(item)
      ? describe(state as Done, goal)
      : {};
  const problem = problemOf(t, item);
  const [before, after] = formatSizes([
    shown.bytes,
    version ? version.bytes : shown.bytes,
    ...(limitBytes === undefined ? [] : [limitBytes]),
  ]);
  const progress =
    state.name === "working"
      ? t.rowWorking
      : state.name === "waiting"
        ? idle
        : undefined;
  const { type, dimensions, capped, whitened } = version?.changes ?? {};
  return (
    <li className="border-t-[1.5px] border-line py-2.5 first:border-t-0 desk:grid desk:grid-cols-[minmax(0,1fr)_minmax(13rem,auto)_8rem] desk:items-center desk:gap-x-6 desk:py-2">
      <FileName name={shown.name} fit={wholeName ? "whole" : "row"} />
      <div className="flex flex-wrap items-center gap-x-3 desk:contents">
        <p className="text-small desk:text-body">
          {version ? (
            <>
              {t.rowFrom(before)} <strong>{t.rowTo(after)}</strong>
            </>
          ) : (
            <>
              <strong>
                <Size text={before} />
              </strong>
              {progress && (
                <span className="ms-3 text-ink-quiet">{progress}</span>
              )}
            </>
          )}
        </p>
        {version && (
          <span className="ms-auto -me-3 desk:me-0 desk:justify-self-end">
            <Button
              variant="row"
              icon="download"
              aria-label={t.rowDownloadName(shown.name)}
              onClick={() => onDownload?.(item)}
            >
              {t.rowDownload}
            </Button>
          </span>
        )}
      </div>
      {(type || dimensions || whitened || fact) && (
        <p className="text-note text-ink-quiet desk:col-span-full">
          {type && t.newType(type.from, type.to)}{" "}
          {capped
            ? t.savedAs(capped.now, capped.wanted)
            : dimensions && t.rowDimensions(dimensions.now)}{" "}
          {whitened && t.whitened} {fact}
        </p>
      )}
      {note && (
        <p className={`text-note desk:col-span-full ${note.look}`}>
          {note.text}
        </p>
      )}
      {problem && (
        <p className="text-note desk:col-span-full">
          <strong className="text-danger">{problem.title}. </strong>
          {problem.text}
        </p>
      )}
    </li>
  );
}
// memo() loses the type parameters, and this gives them back.
const ImageRow = memo(Row) as typeof Row;

interface RowsProps<Goal, Done extends Finished> {
  t: ImageText;
  items: BatchItem<Done>[];
  goal?: Goal;
  /** Must stay the same function, so finished rows are not drawn again. */
  describe?: Describe<Goal, Done>;
  idle?: string;
  onDownload?: Download;
}

export function ImageRows<Goal, Done extends Finished>({
  items,
  ...props
}: RowsProps<Goal, Done>) {
  // A phone leaves out the middle of a long name. Two names that look equal
  // after that are shown in full.
  const names = new Map<string, Set<string>>();
  for (const { shown } of items) {
    const short = phoneStem(shown.name);
    names.set(short, (names.get(short) ?? new Set()).add(shown.name));
  }
  return (
    <ul
      role="list"
      aria-label={props.t.images}
      className="border-t-[1.5px] border-line"
    >
      {items.map((item) => (
        <ImageRow
          key={item.id}
          {...props}
          item={item}
          wholeName={(names.get(phoneStem(item.shown.name))?.size ?? 0) > 1}
        />
      ))}
    </ul>
  );
}

export const totalBytes = (items: BatchItem[]) =>
  items.reduce((sum, { shown }) => sum + shown.bytes, 0);

/** The chosen images, with the button that starts the work. */
export function ChosenImages({
  t,
  number,
  items,
  totalSize,
  accept = usualTypes,
  onStart,
  onFiles,
  onBack,
  children,
}: {
  t: ImageText;
  number: number;
  items: BatchItem[];
  totalSize: string;
  accept?: string;
  onStart?: () => void;
  onFiles?: FilesHandler;
  /** Only when there is a result for another goal, which is not lost. */
  onBack?: () => void;
  /** What the tool says before the work, such as a warning. */
  children?: ReactNode;
}) {
  const usable = items.filter(canRun).length;
  const refused = items.length - usable;
  return (
    <NumberedSection number={number} title={t.images}>
      <div>
        <p className="font-bold">{t.inTotal(items.length, totalSize)}</p>
        {children}
        <p role="status" className="text-note font-bold text-danger">
          {refused > 0 && t.refused(refused)}
        </p>
      </div>
      <Actions>
        {usable > 0 && (
          <Button onClick={onStart}>{t.runSeveral(usable)}</Button>
        )}
        <FileButton
          variant={usable > 0 ? "secondary" : "primary"}
          icon={usable > 0 ? undefined : "image"}
          accept={accept}
          multiple
          onFiles={onFiles}
        >
          {usable > 0 ? t.changeSeveral : t.otherImages}
        </FileButton>
        {onBack && (
          <Button variant="secondary" onClick={onBack}>
            {t.backToEarlier}
          </Button>
        )}
      </Actions>
      <ImageRows t={t} items={items} />
    </NumberedSection>
  );
}

export function SeveralWorkingPanel<Goal, Done extends Finished>({
  t,
  items,
  goal,
  describe,
  progress: { share, position, total },
  onCancel,
  onDownload,
}: RowsProps<Goal, Done> & {
  progress: BatchProgress;
  onCancel?: () => void;
}) {
  const place = t.imageOf(position, total);
  return (
    <StatusSection tone="working" title={t.workingSeveral}>
      <p className="font-bold">{place}</p>
      <ProgressFigure
        t={t}
        label={t.workingSeveral}
        position={place}
        percent={share * 100}
      />
      <Caption>
        {t.keepOpen} {t.cancelKeeps}
      </Caption>
      <Actions>
        <Button variant="secondary" onClick={onCancel}>
          {t.cancel}
        </Button>
      </Actions>
      <ImageRows
        t={t}
        items={items}
        goal={goal}
        describe={describe}
        idle={t.rowWaiting}
        onDownload={onDownload}
      />
    </StatusSection>
  );
}

/** One button for all images. It answers when the ZIP takes a while. */
function ZipButton({
  t,
  count,
  onDownload,
}: {
  t: ImageText;
  count: number;
  onDownload?: () => Promise<void>;
}) {
  const busy = useRef(false);
  const [state, setState] = useState<"ready" | "slow" | "failed">("ready");
  const download = async () => {
    if (busy.current || !onDownload) return;
    busy.current = true;
    // Most ZIP files are ready at once, and then a new label would only flash.
    const timer = setTimeout(() => setState("slow"), 300);
    let end: "ready" | "failed" = "ready";
    try {
      await onDownload();
    } catch {
      end = "failed";
    }
    clearTimeout(timer);
    busy.current = false;
    setState(end);
  };
  return (
    <>
      <Button
        icon="download"
        aria-disabled={state === "slow" || undefined}
        onClick={() => void download()}
      >
        {state === "slow" ? t.makingZip : t.downloadZip(count)}
      </Button>
      {state === "failed" && (
        <p
          role="alert"
          className="text-note font-bold text-danger desk:order-last desk:w-full"
        >
          {t.zipFailed}
        </p>
      )}
    </>
  );
}

export interface Head {
  tone: Tone;
  title: string;
}

/** The bar of the result: how many images the student can use now. */
export function headOf(
  t: ImageText,
  { total, ready, rest, refused }: BatchSummary,
  stopped: Problem | null,
  /** True when a result is not what the student asked for. */
  warning = false,
): Head {
  if (stopped) return { tone: "danger", title: t.problems[stopped].title };
  if (ready === 0) return { tone: "danger", title: t.noneReady };
  return {
    tone: warning || rest + refused > 0 ? "warning" : "success",
    title: ready === total ? t.allReady(total) : t.readyOf(ready, total),
  };
}

export interface ResultActions {
  onDownload?: Download;
  /** Rejects when the ZIP could not be made. */
  onDownloadAll?: () => Promise<void>;
  onRest?: () => void;
  /** Only when there is a result for another goal, which is not lost. */
  onBack?: () => void;
  onAnother?: () => void;
}

/** What is ready, with every way to save it and to go on. */
export function SeveralResultPanel<Goal, Done extends Finished>({
  t,
  head,
  items,
  goal,
  describe,
  stopped,
  children,
  action,
  onDownload,
  onDownloadAll,
  onRest,
  onBack,
  onAnother,
}: Omit<RowsProps<Goal, Done>, "idle"> &
  ResultActions & {
    head?: Head;
    /** What stopped all the images that are left. */
    stopped: Problem | null;
    /** The result of this tool in one look. */
    children?: ReactNode;
    /** One more button, for this tool. */
    action?: ReactNode;
  }) {
  const summary = summaryOf(items);
  const { ready, made, kept, rest, refused } = summary;
  const zip = made > 0 && ready > 1;
  const onlyOne = made === 1 && ready === 1 ? items.find(isReady) : null;
  const canDownload = zip || Boolean(onlyOne);
  // Trying again cannot help a browser that is too old.
  const canGoOn = rest > 0 && stopped !== "unsupported";
  return (
    <StatusSection {...(head ?? headOf(t, summary, stopped))}>
      {stopped && <p>{t.problems[stopped].text}</p>}
      {children}
      {refused > 0 && (
        <p className="font-bold text-danger">{t.refused(refused)}</p>
      )}
      {!canDownload && ready > 0 && <p>{t.noneToDownload}</p>}
      <Actions>
        {zip && <ZipButton t={t} count={ready} onDownload={onDownloadAll} />}
        {onlyOne && (
          <Button icon="download" onClick={() => onDownload?.(onlyOne)}>
            {t.download}
          </Button>
        )}
        {canGoOn && (
          <Button
            variant={canDownload ? "secondary" : "primary"}
            onClick={onRest}
          >
            {t.runRest(rest)}
          </Button>
        )}
        {action}
        {onBack && (
          <Button variant="secondary" onClick={onBack}>
            {t.backToEarlier}
          </Button>
        )}
        <Button
          variant={canDownload || canGoOn ? "secondary" : "primary"}
          onClick={onAnother}
        >
          {t.anotherSeveral}
        </Button>
      </Actions>
      <Caption>
        {t.unchangedSeveral} {zip && kept > 0 && t.zipHasOriginals}
      </Caption>
      <ImageRows
        t={t}
        items={items}
        goal={goal}
        describe={describe}
        idle={t.rowNotDone}
        onDownload={onDownload}
      />
    </StatusSection>
  );
}

/** For the live region: the size of everything that is ready. */
export const readyBytes = (items: BatchItem[]) =>
  formatBytes(summaryOf(items).after);
