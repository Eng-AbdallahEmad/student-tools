import { useRef, useState, type ReactNode } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { DropArea } from "../../components/drop-area";
import { FileName } from "../../components/file-name";
import { Icon } from "../../components/icon";
import { QuantityGrid } from "../../components/quantity-grid";
import { NumberedSection, StatusSection } from "../../components/sheet-section";
import type { Locale } from "../../i18n/locales";
import { formatBytes, formatSizes } from "../../site/format-bytes";
import { excessBubbles, resultBubbles, targetBubbles } from "./quantity";
import { goalOf, targetSizes, type Goal } from "./goal";
import { SizeQuestion, type AnswerProps } from "./size-question";
import { compressText, type CompressText, type Problem } from "./text";

// One panel for each state of the tool. They only show what they are given:
// image-compress.tsx does the work and decides which panel is on screen.

const accept = "image/jpeg,image/png,image/webp";

export interface ImageFile {
  name: string;
  bytes: number;
}

type FilesHandler = (files: File[]) => void;

/** A formatted size. Sizes on one screen come from one formatSizes call. */
function Size({ text, mayWrap }: { text: string; mayWrap?: boolean }) {
  // The unit moves to a second line when the text is very large.
  return (
    <bdi dir="ltr" className={mayWrap ? "whitespace-normal" : undefined}>
      {mayWrap ? text.replace("\u00a0", " ") : text}
    </bdi>
  );
}

function Caption({ children }: { children: ReactNode }) {
  return <p className="text-note text-ink-quiet desk:text-small">{children}</p>;
}

function FileLine({
  name,
  size,
  tooLarge,
}: {
  name: string;
  size: string;
  tooLarge?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3">
      <FileName name={name} />
      <span
        className={`shrink-0 text-small font-bold desk:text-body ${tooLarge ? "text-danger" : ""}`}
      >
        <Size text={size} />
      </span>
    </div>
  );
}

/** Changes that the student did not ask for by name. */
export interface Changes {
  type?: { from: string; to: string };
  dimensions?: { now: [number, number]; before: [number, number] };
}

function ChangeNotes({ t, changes }: { t: CompressText; changes?: Changes }) {
  if (!changes?.type && !changes?.dimensions) return null;
  const { type, dimensions } = changes;
  return (
    <p>
      {type && t.newType(type.from, type.to)}{" "}
      {dimensions && t.newDimensions(dimensions.now, dimensions.before)}
    </p>
  );
}

function BeforeAfter({
  t,
  original,
  result,
}: {
  t: CompressText;
  original: string;
  result: string;
}) {
  return (
    <dl className="flex flex-wrap items-baseline-last gap-x-6 desk:gap-x-12">
      <div>
        <dt className="text-note text-ink-quiet">{t.before}</dt>
        <dd className="figure text-title desk:text-head">
          <Size text={original} />
        </dd>
      </div>
      <div>
        <dt className="text-note text-ink-quiet">{t.after}</dt>
        <dd className="figure text-figure desk:text-figure-lg">
          <Size text={result} mayWrap />
        </dd>
      </div>
    </dl>
  );
}

export function EmptyPanel({
  locale,
  privacy,
  answer,
  onAnswer,
  onFiles,
}: {
  locale: Locale;
  privacy: string;
  onFiles?: FilesHandler;
} & AnswerProps) {
  const t = compressText[locale];
  return (
    <>
      <SizeQuestion t={t} answer={answer} onAnswer={onAnswer} />
      <NumberedSection number={2} title={t.images}>
        <DropArea label={t.drop} onFiles={onFiles}>
          <FileButton icon="image" accept={accept} onFiles={onFiles}>
            {t.choose}
          </FileButton>
        </DropArea>
        <p className="flex gap-2 text-note desk:hidden">
          <span className="-ms-1 mt-0.5 text-line">
            <Icon name="device" small />
          </span>
          {privacy}
        </p>
      </NumberedSection>
    </>
  );
}

export function ChosenPanel({
  locale,
  file,
  answer,
  onAnswer,
  onStart,
  onFiles,
}: {
  locale: Locale;
  file: ImageFile;
  onStart?: (goal: Goal) => void;
  onFiles?: FilesHandler;
} & AnswerProps) {
  const t = compressText[locale];
  const [fileSize, ...sizeTexts] = formatSizes([file.bytes, ...targetSizes]);
  const goal = goalOf(answer);
  const [asked, setAsked] = useState(false);
  const number = useRef<HTMLInputElement>(null);
  const start = () => {
    if (goal) {
      onStart?.(goal);
    } else {
      setAsked(true);
      number.current?.focus();
    }
  };
  return (
    <>
      <SizeQuestion
        t={t}
        sizeTexts={sizeTexts}
        answer={answer}
        onAnswer={onAnswer}
        numberMissing={asked && goal === null}
        numberRef={number}
      />
      <NumberedSection number={2} title={t.image}>
        <FileLine name={file.name} size={fileSize} />
        <QuantityGrid filled={100} />
        <Caption>
          {goal?.by === "quality" ? t.qualityNote : t.eachBubble}{" "}
          {goal?.by === "size" &&
            (file.bytes < goal.bytes
              ? t.alreadyUnder
              : t.targetIs(targetBubbles(goal.bytes, file.bytes)))}
        </Caption>
        <Actions>
          <Button onClick={start}>{t.compress}</Button>
          <FileButton
            variant="secondary"
            accept={accept}
            onFiles={onFiles}
          >
            {t.change}
          </FileButton>
        </Actions>
      </NumberedSection>
    </>
  );
}

export function WorkingPanel({
  locale,
  file,
  percent,
  onCancel,
}: {
  locale: Locale;
  file: ImageFile;
  percent: number;
  onCancel?: () => void;
}) {
  const t = compressText[locale];
  const done = Math.min(100, Math.max(0, Math.floor(percent)));
  return (
    <StatusSection tone="working" title={t.working}>
      <FileLine name={file.name} size={formatBytes(file.bytes)} />
      <div
        role="progressbar"
        aria-label={t.working}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={done}
        aria-valuetext={t.progress(done)}
      >
        <QuantityGrid filled={done} />
      </div>
      <p className="figure text-figure desk:text-figure-lg">
        <bdi dir="ltr">{done}%</bdi>
      </p>
      <Caption>{t.keepOpen}</Caption>
      <Actions>
        <Button variant="secondary" onClick={onCancel}>
          {t.cancel}
        </Button>
      </Actions>
    </StatusSection>
  );
}

interface ResultProps {
  locale: Locale;
  file: ImageFile;
  resultBytes: number;
  changes?: Changes;
  onDownload?: () => void;
}

export function DonePanel({
  locale,
  file,
  resultBytes,
  goal,
  changes,
  onDownload,
  onAnother,
}: ResultProps & { goal: Goal; onAnother?: () => void }) {
  const t = compressText[locale];
  const targetBytes = goal.by === "size" ? goal.bytes : null;
  const [original, result, target] = formatSizes([
    file.bytes,
    resultBytes,
    ...(targetBytes === null ? [] : [targetBytes]),
  ]);
  const share = resultBubbles({
    original: file.bytes,
    result: resultBytes,
    target: targetBytes ?? Infinity,
  });
  return (
    <StatusSection tone="success" title={t.done}>
      <FileName name={file.name} />
      <BeforeAfter t={t} original={original} result={result} />
      <p className="flex items-center gap-2 font-bold text-success desk:text-lead">
        <span className="-ms-1">
          <Icon name="check" />
        </span>
        {goal.by === "size" ? t.met(target) : t.atQuality(goal.percent)}
      </p>
      <QuantityGrid filled={share.left} erasing />
      <Caption>{t.left(share)}</Caption>
      <ChangeNotes t={t} changes={changes} />
      <Actions>
        <Button icon="download" onClick={onDownload}>
          {t.download}
        </Button>
        <Button variant="secondary" onClick={onAnother}>
          {t.another}
        </Button>
      </Actions>
      <Caption>{t.unchanged}</Caption>
    </StatusSection>
  );
}

export function TargetMissedPanel({
  locale,
  file,
  resultBytes,
  targetBytes,
  changes,
  onDownload,
  onGoSmaller,
  smallest,
}: ResultProps & {
  targetBytes: number;
  onGoSmaller?: () => void;
  /** Less clarity was tried too, and it did not help. */
  smallest?: boolean;
}) {
  const t = compressText[locale];
  const [original, result, target] = formatSizes([
    file.bytes,
    resultBytes,
    targetBytes,
  ]);
  const share = resultBubbles({
    original: file.bytes,
    result: resultBytes,
    target: targetBytes,
  });
  return (
    <StatusSection tone="warning" title={t.missed}>
      <FileName name={file.name} />
      <BeforeAfter t={t} original={original} result={result} />
      <p className="font-bold text-warning desk:text-lead">
        {t.wanted(target)}
      </p>
      <QuantityGrid
        filled={share.left - share.over}
        over={share.over}
        erasing
      />
      <Caption>{smallest ? t.smallest : t.missedWhy(share)}</Caption>
      <Actions>
        <Button icon="download" onClick={onDownload}>
          {t.downloadSize(result)}
        </Button>
        {!smallest && (
          <Button variant="caution" onClick={onGoSmaller}>
            {t.goSmaller}
          </Button>
        )}
      </Actions>
      <ChangeNotes t={t} changes={changes} />
    </StatusSection>
  );
}

/** Nothing to download: the original is already the best version. */
export function KeptPanel({
  locale,
  file,
  goal,
  smallest,
  onGoSmaller,
  onAnother,
}: {
  locale: Locale;
  file: ImageFile;
  goal: Goal;
  smallest?: boolean;
  onGoSmaller?: () => void;
  onAnother?: () => void;
}) {
  const t = compressText[locale];
  const targetBytes = goal.by === "size" ? goal.bytes : null;
  const under = targetBytes !== null && file.bytes < targetBytes;
  const [size, target] = formatSizes([
    file.bytes,
    ...(targetBytes === null ? [] : [targetBytes]),
  ]);
  return (
    <StatusSection
      tone={under ? "success" : "warning"}
      title={under ? t.keptUnder : t.keptLarger}
    >
      <FileLine name={file.name} size={size} />
      {targetBytes !== null && (
        <p
          className={`font-bold desk:text-lead ${under ? "text-success" : "text-warning"}`}
        >
          {t.wanted(target)}
        </p>
      )}
      <p>
        {under ? t.keptUnderWhy : t.keptLargerWhy}{" "}
        {targetBytes === null && t.keptTrySize}
        {smallest && t.smallest}
      </p>
      <Actions>
        <Button onClick={onAnother}>{t.another}</Button>
        {!under && !smallest && targetBytes !== null && (
          <Button variant="caution" onClick={onGoSmaller}>
            {t.goSmaller}
          </Button>
        )}
      </Actions>
      <Caption>{t.unchanged}</Caption>
    </StatusSection>
  );
}

export interface PreviewImage {
  src: string;
  bytes: number;
}

/** A missing picture must not look like a picture with nothing on it. */
function ClarityImage({
  t,
  src,
  alt,
}: {
  t: CompressText;
  src: string;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p className="border-2 border-dashed border-ink-quiet p-3 text-note">
        {t.noPreview}
      </p>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={640}
      height={230}
      onError={() => setFailed(true)}
      className="block h-auto w-full border-2 border-line"
    />
  );
}

/** Only after the student asks for it. Going back is the main action. */
export function LowerClarityPanel({
  locale,
  current,
  smaller,
  targetBytes,
  onBack,
  onDownload,
}: {
  locale: Locale;
  current: PreviewImage;
  smaller: PreviewImage;
  targetBytes: number;
  onBack?: () => void;
  onDownload?: () => void;
}) {
  const t = compressText[locale];
  const [currentSize, smallerSize, target] = formatSizes([
    current.bytes,
    smaller.bytes,
    targetBytes,
  ]);
  const versions = [
    { src: current.src, size: currentSize, label: t.current, alt: t.clearAlt },
    { src: smaller.src, size: smallerSize, label: t.smaller, alt: t.lowerAlt },
  ];
  return (
    <StatusSection tone="warning" title={t.lower}>
      <p>
        <strong>{t.lowerWarning}</strong> {t.lowerAdvice}
      </p>
      {smaller.bytes >= targetBytes && (
        <p className="font-bold text-warning">{t.stillOver(target)}</p>
      )}
      <div className="grid gap-2 desk:grid-cols-2 desk:gap-5">
        {versions.map(({ src, size, label, alt }) => (
          <figure key={label}>
            <ClarityImage t={t} src={src} alt={alt} />
            <figcaption className="pt-1 text-note">
              {label}{" "}
              <strong>
                <Size text={size} />
              </strong>
            </figcaption>
          </figure>
        ))}
      </div>
      <Caption>{t.samePart}</Caption>
      <Actions>
        <Button onClick={onBack}>{t.back(currentSize)}</Button>
        <Button variant="caution" icon="download" onClick={onDownload}>
          {t.downloadLower(smallerSize)}
        </Button>
      </Actions>
    </StatusSection>
  );
}

/** The limit that a file is over. */
export type OverLimit =
  | { by: "bytes"; limit: number }
  | { by: "pixels"; limit: number; width: number; height: number };

/** Rounded away from each other, so they never look equal. */
const megapixels = (pixels: number, round: (value: number) => number) =>
  String(round(pixels / 100_000) / 10);

export function TooLargePanel({
  locale,
  file,
  over,
  limitNote,
  onFiles,
}: {
  locale: Locale;
  file: ImageFile;
  over: OverLimit;
  /** Shown after the limit. Only the preview build passes one. */
  limitNote?: string;
  onFiles?: FilesHandler;
}) {
  const t = compressText[locale];
  const byBytes = over.by === "bytes";
  const [fileSize, limitSize] = formatSizes([
    file.bytes,
    ...(byBytes ? [over.limit] : []),
  ]);
  const amount = byBytes ? file.bytes : over.width * over.height;
  return (
    <StatusSection tone="danger" title={byBytes ? t.tooLarge : t.tooManyPixels}>
      <FileLine name={file.name} size={fileSize} tooLarge={byBytes} />
      <QuantityGrid filled={100} excess={excessBubbles(amount, over.limit)} />
      {!byBytes && (
        <p>
          {t.dimensionsAre(
            over.width,
            over.height,
            megapixels(amount, Math.ceil),
          )}
        </p>
      )}
      <p>
        {t.limitIs}{" "}
        <strong
          className={
            limitNote
              ? "inline-block border-2 border-dashed border-ink-quiet px-1.5 leading-normal"
              : ""
          }
        >
          {byBytes ? (
            <Size text={limitSize} />
          ) : (
            t.megapixels(megapixels(over.limit, Math.floor))
          )}
          {limitNote && ` (${limitNote})`}
        </strong>
        . {t.notCollege}
      </p>
      <p>
        <strong>{t.firstFix}</strong> {t.reduceFirst}
      </p>
      <Actions>
        <FileButton icon="image" accept={accept} onFiles={onFiles}>
          {t.chooseOther}
        </FileButton>
      </Actions>
      <Caption>{t.notCompressed}</Caption>
    </StatusSection>
  );
}

/** Everything else that can stop the tool, with what helps. */
export function ProblemPanel({
  locale,
  file,
  problem,
  onTryAgain,
  onFiles,
}: {
  locale: Locale;
  file: ImageFile;
  problem: Problem;
  /** Only when the same file may work the next time. */
  onTryAgain?: () => void;
  onFiles?: FilesHandler;
}) {
  const t = compressText[locale];
  const { title, text } = t.problems[problem];
  return (
    <StatusSection tone="danger" title={title}>
      <FileLine name={file.name} size={formatBytes(file.bytes)} />
      <p>{text}</p>
      <Actions>
        {onTryAgain && <Button onClick={onTryAgain}>{t.tryAgain}</Button>}
        <FileButton
          variant={onTryAgain ? "secondary" : "primary"}
          icon="image"
          accept={accept}
          onFiles={onFiles}
        >
          {t.chooseOther}
        </FileButton>
      </Actions>
      <Caption>{t.notCompressed}</Caption>
    </StatusSection>
  );
}
