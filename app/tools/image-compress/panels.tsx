import { useState } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { DropArea } from "../../components/drop-area";
import { FileName } from "../../components/file-name";
import { Icon } from "../../components/icon";
import { QuantityGrid } from "../../components/quantity-grid";
import { NumberedSection, StatusSection } from "../../components/sheet-section";
import type { Locale } from "../../i18n/locales";
import { formatBytes, formatSizes } from "../../site/format-bytes";
import { excessBubbles, resultBubbles, targetBubbles } from "./quantity";
import { targetSizes, type Goal } from "./goal";
import type { Changes } from "./image";
import type { OverLimit } from "./limits";
import {
  accept,
  BeforeAfter,
  Caption,
  ChangeNotes,
  FileLine,
  megapixels,
  Size,
  type FilesHandler,
  type ImageFile,
} from "./parts";
import { SizeQuestion, useStart, type AnswerProps } from "./size-question";
import { compressText, type CompressText, type Problem } from "./text";

// One panel for each state of the tool. They only show what they are given:
// image-compress.tsx does the work and decides which panel is on screen.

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
          <FileButton icon="image" accept={accept} multiple onFiles={onFiles}>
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
  earlierBytes,
  onBack,
}: {
  locale: Locale;
  file: ImageFile;
  onStart?: (goal: Goal) => void;
  onFiles?: FilesHandler;
  /** Size of the result for another goal, which is not lost. */
  earlierBytes?: number;
  onBack?: () => void;
} & AnswerProps) {
  const t = compressText[locale];
  const [fileSize, ...sizeTexts] = formatSizes([file.bytes, ...targetSizes]);
  const { goal, start, numberMissing, numberRef } = useStart(answer, onStart);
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
      <NumberedSection number={2} title={t.image}>
        <FileLine name={file.name} size={fileSize} oneLine />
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
            multiple
            onFiles={onFiles}
          >
            {t.change}
          </FileButton>
          <BackButton t={t} bytes={earlierBytes} onBack={onBack} />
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

/** The way back to a version that is already finished. */
function BackButton({
  t,
  bytes,
  onBack,
}: {
  t: CompressText;
  /** Undefined when there is no such version. */
  bytes?: number;
  onBack?: () => void;
}) {
  return (
    bytes !== undefined && (
      <Button variant="secondary" onClick={onBack}>
        {t.back(formatBytes(bytes))}
      </Button>
    )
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
  noQuality,
  onDownload,
  onSetSize,
  onAnother,
}: ResultProps & {
  goal: Goal;
  /** The student asked for a quality, but this image has none. */
  noQuality?: boolean;
  /** The same image again, with a target size. */
  onSetSize?: () => void;
  onAnother?: () => void;
}) {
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
      {noQuality ? (
        <p>
          <strong>{t.noQuality}</strong> {t.sizeInstead}
        </p>
      ) : (
        <p className="flex items-center gap-2 font-bold text-success desk:text-lead">
          <span className="-ms-1">
            <Icon name="check" />
          </span>
          {goal.by === "size" ? t.met(target) : t.atQuality(goal.percent)}
        </p>
      )}
      <QuantityGrid filled={share.left} erasing />
      <Caption>{t.left(share)}</Caption>
      <ChangeNotes t={t} changes={changes} />
      <Actions>
        <Button icon="download" onClick={onDownload}>
          {t.download}
        </Button>
        {noQuality && (
          <Button variant="secondary" onClick={onSetSize}>
            {t.useSize}
          </Button>
        )}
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
  onChangeTarget,
  onAnother,
  smallest,
}: ResultProps & {
  targetBytes: number;
  onGoSmaller?: () => void;
  /** The same image again, with another target. */
  onChangeTarget?: () => void;
  onAnother?: () => void;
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
        <Button variant="secondary" onClick={onChangeTarget}>
          {t.changeTarget}
        </Button>
        <Button variant="secondary" onClick={onAnother}>
          {t.another}
        </Button>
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
  noQuality,
  earlierBytes,
  onGoSmaller,
  onSetSize,
  onBack,
  onAnother,
}: {
  locale: Locale;
  file: ImageFile;
  goal: Goal;
  smallest?: boolean;
  /** The student asked for a quality, but this image has none. */
  noQuality?: boolean;
  /** Size of the result for another goal, which is not lost. */
  earlierBytes?: number;
  onGoSmaller?: () => void;
  onSetSize?: () => void;
  onBack?: () => void;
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
        {targetBytes === null &&
          (noQuality ? `${t.noQuality} ${t.sizeInstead}` : t.keptTrySize)}
        {smallest && t.smallest}
      </p>
      <Actions>
        <Button onClick={onAnother}>{t.another}</Button>
        {noQuality && (
          <Button variant="secondary" onClick={onSetSize}>
            {t.useSize}
          </Button>
        )}
        <BackButton t={t} bytes={earlierBytes} onBack={onBack} />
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

export function TooLargePanel({
  locale,
  file,
  over,
  onFiles,
}: {
  locale: Locale;
  file: ImageFile;
  over: OverLimit;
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
        <strong>
          {byBytes ? (
            <Size text={limitSize} />
          ) : (
            t.megapixels(megapixels(over.limit, Math.floor))
          )}
        </strong>
        . {t.notCollege}
      </p>
      <p>
        <strong>{t.firstFix}</strong> {t.reduceFirst}
      </p>
      <Actions>
        <FileButton icon="image" accept={accept} multiple onFiles={onFiles}>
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
  current,
  onBack,
  onDownload,
  onTryAgain,
  onFiles,
}: {
  locale: Locale;
  file: ImageFile;
  problem: Problem;
  /** The result that was there before this work. It is never lost. */
  current?: {
    bytes: number;
    /** False when the original was the best version. */
    canDownload: boolean;
  };
  onBack?: () => void;
  onDownload?: () => void;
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
        {current?.canDownload && (
          <Button icon="download" onClick={onDownload}>
            {t.downloadSize(formatBytes(current.bytes))}
          </Button>
        )}
        <BackButton t={t} bytes={current?.bytes} onBack={onBack} />
        {onTryAgain && (
          <Button
            variant={current ? "secondary" : "primary"}
            onClick={onTryAgain}
          >
            {t.tryAgain}
          </Button>
        )}
        {!current && (
          <FileButton
            variant={onTryAgain ? "secondary" : "primary"}
            icon="image"
            accept={accept}
            multiple
            onFiles={onFiles}
          >
            {t.chooseOther}
          </FileButton>
        )}
      </Actions>
      <Caption>{current ? t.currentKept : t.notCompressed}</Caption>
    </StatusSection>
  );
}
