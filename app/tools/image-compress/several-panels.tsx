import { memo, useRef, useState } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { FileName, phoneStem } from "../../components/file-name";
import { Icon } from "../../components/icon";
import { QuantityGrid } from "../../components/quantity-grid";
import {
  NumberedSection,
  StatusSection,
  type Tone,
} from "../../components/sheet-section";
import { ltr } from "../../i18n/bidi";
import type { Locale } from "../../i18n/locales";
import { formatBytes, formatSizes } from "../../site/format-bytes";
import {
  canRun,
  isReady,
  summaryOf,
  type BatchItem,
  type BatchProgress,
  type BatchSummary,
} from "./batch";
import { targetSizes, type Goal } from "./goal";
import { ignoresQuality } from "./image";
import { accept, BeforeAfter, Caption, megapixels, Size } from "./parts";
import { resultBubbles } from "./quantity";
import { SizeQuestion, useStart, type AnswerProps } from "./size-question";
import { compressText, type CompressText, type Problem } from "./text";

// The same steps as in panels.tsx, for more than one image. The main button
// always stands above the list, because the list has no end.

type Download = (item: BatchItem) => void;

/** What the list says about an image that is not a smaller version. */
function noteOf(t: CompressText, { shown, state }: BatchItem) {
  switch (state.name) {
    case "missed":
      return { look: "text-warning", text: t.rowOver };
    case "kept":
      if (state.under) return { look: "text-ink-quiet", text: t.rowUnder };
      return {
        look: "text-warning",
        text: state.noQuality
          ? `${t.rowNotSmaller} ${t.noQuality}`
          : t.rowNotSmaller,
      };
    case "problem":
      return { look: "", ...t.problems[state.problem] };
    case "too-large": {
      const { over } = state;
      if (over.by === "bytes") {
        const [, limit] = formatSizes([shown.bytes, over.limit]);
        return {
          look: "",
          title: t.tooLarge,
          text: `${t.limitIs} ${ltr(limit)}.`,
        };
      }
      const { width, height, limit } = over;
      const size = megapixels(width * height, Math.ceil);
      return {
        look: "",
        title: t.tooManyPixels,
        text: `${t.dimensionsAre(width, height, size)} ${t.limitIs} ${t.megapixels(megapixels(limit, Math.floor))}.`,
      };
    }
    default:
      return null;
  }
}

/** The goal was a quality, and this image has none. */
const hasNoQuality = ({ state }: BatchItem, goal?: Goal): boolean =>
  goal !== undefined &&
  ("version" in state
    ? ignoresQuality(goal, state.version)
    : state.name === "kept" && state.noQuality === true);

const ImageRow = memo(function ImageRow({
  t,
  item,
  targetBytes,
  noQuality,
  idle,
  wholeName,
  onDownload,
}: {
  t: CompressText;
  item: BatchItem;
  targetBytes?: number;
  noQuality: boolean;
  /** What a waiting image is called in this step. */
  idle?: string;
  wholeName: boolean;
  onDownload?: Download;
}) {
  const { shown, state } = item;
  const version = "version" in state ? state.version : null;
  const [before, after] = formatSizes([
    shown.bytes,
    version ? version.bytes : shown.bytes,
    // So that 499.8 KB never looks like the 500 KB that it had to be under.
    ...(targetBytes === undefined ? [] : [targetBytes]),
  ]);
  const note = noteOf(t, item);
  const progress =
    state.name === "working"
      ? t.rowWorking
      : state.name === "waiting"
        ? idle
        : undefined;
  const { type, dimensions } = version?.changes ?? {};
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
      {(type || dimensions || (version && noQuality)) && (
        <p className="text-note text-ink-quiet desk:col-span-full">
          {type && t.newType(type.from, type.to)}{" "}
          {dimensions && t.rowDimensions(dimensions.now)}{" "}
          {version && noQuality && t.noQuality}
        </p>
      )}
      {note && (
        <p className={`text-note desk:col-span-full ${note.look}`}>
          {"title" in note && (
            <strong className="text-danger">{note.title}. </strong>
          )}
          {note.text}
        </p>
      )}
    </li>
  );
});

function ImageRows({
  t,
  items,
  goal,
  idle,
  onDownload,
}: {
  t: CompressText;
  items: BatchItem[];
  goal?: Goal;
  idle?: string;
  onDownload?: Download;
}) {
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
      aria-label={t.images}
      className="border-t-[1.5px] border-line"
    >
      {items.map((item) => (
        <ImageRow
          key={item.id}
          t={t}
          item={item}
          targetBytes={goal?.by === "size" ? goal.bytes : undefined}
          noQuality={hasNoQuality(item, goal)}
          idle={idle}
          wholeName={(names.get(phoneStem(item.shown.name))?.size ?? 0) > 1}
          onDownload={onDownload}
        />
      ))}
    </ul>
  );
}

export function SeveralChosenPanel({
  locale,
  items,
  answer,
  onAnswer,
  onStart,
  onFiles,
  onBack,
}: {
  locale: Locale;
  items: BatchItem[];
  onStart?: (goal: Goal) => void;
  onFiles?: (files: File[]) => void;
  /** Only when there is a result for another goal, which is not lost. */
  onBack?: () => void;
} & AnswerProps) {
  const t = compressText[locale];
  const { goal, start, numberMissing, numberRef } = useStart(answer, onStart);
  const total = items.reduce((sum, { shown }) => sum + shown.bytes, 0);
  const [totalSize, ...sizeTexts] = formatSizes([total, ...targetSizes]);
  const usable = items.filter(canRun).length;
  const refused = items.length - usable;
  return (
    <>
      <SizeQuestion
        t={t}
        sizeTexts={sizeTexts}
        answer={answer}
        onAnswer={onAnswer}
        numberMissing={numberMissing}
        numberRef={numberRef}
      />
      <NumberedSection number={2} title={t.images}>
        <div>
          <p className="font-bold">{t.inTotal(items.length, totalSize)}</p>
          <Caption>
            {goal?.by === "quality" ? t.qualityNote : t.forEach}
          </Caption>
          <p role="status" className="text-note font-bold text-danger">
            {refused > 0 && t.refused(refused)}
          </p>
        </div>
        <Actions>
          {usable > 0 && (
            <Button onClick={start}>{t.compressSeveral(usable)}</Button>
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
    </>
  );
}

export function SeveralWorkingPanel({
  locale,
  items,
  goal,
  progress: { share, position, total },
  onCancel,
  onDownload,
}: {
  locale: Locale;
  items: BatchItem[];
  goal: Goal;
  progress: BatchProgress;
  onCancel?: () => void;
  onDownload?: Download;
}) {
  const t = compressText[locale];
  const done = Math.min(100, Math.max(0, Math.floor(share * 100)));
  return (
    <StatusSection tone="working" title={t.workingSeveral}>
      <p className="font-bold">{t.imageOf(position, total)}</p>
      <div
        role="progressbar"
        aria-label={t.workingSeveral}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={done}
        aria-valuetext={`${t.imageOf(position, total)}. ${t.progress(done)}`}
      >
        <QuantityGrid filled={done} />
      </div>
      <p className="figure text-figure desk:text-figure-lg">
        <bdi dir="ltr">{done}%</bdi>
      </p>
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
  t: CompressText;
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

/** The bar of the result: how many images the student can use now. */
function headOf(
  t: CompressText,
  { total, ready, compressed, keptUnder, rest, refused }: BatchSummary,
  over: number,
  stopped: Problem | null,
): { tone: Tone; title: string } {
  if (stopped) return { tone: "danger", title: t.problems[stopped].title };
  if (ready === 0) return { tone: "danger", title: t.noneReady };
  if (compressed === 0 && ready === total) {
    return keptUnder === total
      ? { tone: "success", title: t.allUnder }
      : { tone: "warning", title: t.noneSmaller };
  }
  return {
    tone: over + rest + refused > 0 ? "warning" : "success",
    title: ready === total ? t.allReady(total) : t.readyOf(ready, total),
  };
}

export function SeveralDonePanel({
  locale,
  items,
  goal,
  stopped = null,
  onDownload,
  onDownloadAll,
  onRest,
  onSetSize,
  onBack,
  onAnother,
}: {
  locale: Locale;
  items: BatchItem[];
  goal: Goal;
  /** What stopped all the images that are left. */
  stopped?: Problem | null;
  onDownload?: Download;
  /** Rejects when the ZIP could not be made. */
  onDownloadAll?: () => Promise<void>;
  onRest?: () => void;
  /** The same images again, with a target size. */
  onSetSize?: () => void;
  /** Only when there is a result for another goal, which is not lost. */
  onBack?: () => void;
  onAnother?: () => void;
}) {
  const t = compressText[locale];
  const summary = summaryOf(items);
  const { ready, compressed, missed, kept, keptUnder, rest, refused } = summary;
  const bySize = goal.by === "size";
  const over = missed + (bySize ? kept - keptUnder : 0);
  const [before, after, target] = formatSizes([
    summary.before,
    summary.after,
    ...(bySize ? [goal.bytes] : []),
  ]);
  const share = resultBubbles({
    original: summary.before,
    result: summary.after,
    target: Infinity,
  });
  const noQuality = items.some((item) => hasNoQuality(item, goal));
  const zip = compressed > 0 && ready > 1;
  const onlyOne = compressed === 1 && ready === 1 ? items.find(isReady) : null;
  const canDownload = zip || Boolean(onlyOne);
  // Trying again cannot help a browser that is too old.
  const canGoOn = rest > 0 && stopped !== "unsupported";
  return (
    <StatusSection {...headOf(t, summary, over, stopped)}>
      {stopped && <p>{t.problems[stopped].text}</p>}
      {compressed > 0 && (
        <>
          <BeforeAfter t={t} original={before} result={after} />
          {over > 0 ? (
            <p className="font-bold text-warning desk:text-lead">
              {t.someOver(over, target)}
            </p>
          ) : (
            // It would be true for some of the images only.
            !noQuality && (
              <p className="flex items-center gap-2 font-bold text-success desk:text-lead">
                <span className="-ms-1">
                  <Icon name="check" />
                </span>
                {bySize ? t.eachMet(target) : t.atQuality(goal.percent)}
              </p>
            )
          )}
          <QuantityGrid filled={share.left} erasing />
          <Caption>{t.leftSeveral(share)}</Caption>
        </>
      )}
      {noQuality && (
        <p>
          <strong>{t.noQuality}</strong> {t.sizeInstead}
        </p>
      )}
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
            {t.compressRest(rest)}
          </Button>
        )}
        {noQuality && (
          <Button variant="secondary" onClick={onSetSize}>
            {t.useSize}
          </Button>
        )}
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
        idle={t.rowNotDone}
        onDownload={onDownload}
      />
    </StatusSection>
  );
}

/** For the live region: the size of everything that is ready. */
export const readyBytes = (items: BatchItem[]) =>
  formatBytes(summaryOf(items).after);
