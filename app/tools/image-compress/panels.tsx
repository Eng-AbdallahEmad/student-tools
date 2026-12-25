import { useState } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { FileName } from "../../components/file-name";
import { Icon } from "../../components/icon";
import { QuantityGrid } from "../../components/quantity-grid";
import { NumberedSection, StatusSection } from "../../components/sheet-section";
import type { Locale } from "../../i18n/locales";
import { formatSizes } from "../../site/format-bytes";
import type { Changes } from "../shared/image-file";
import { BackButton, FirstChoice } from "../shared/image-panels";
import {
  accept,
  BeforeAfter,
  Caption,
  ChangeNotes,
  FileLine,
  Size,
  type FilesHandler,
  type ImageFile,
} from "../shared/image-parts";
import { resultBubbles, targetBubbles } from "../shared/quantity";
import { targetSizes, type Goal } from "./goal";
import { SizeQuestion, useStart, type AnswerProps } from "./size-question";
import { compressText, type CompressText } from "./text";

// One panel for each state that only this tool has. They only show what they are
// given: image-compress.tsx does the work and decides what is on screen.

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
        <FirstChoice t={t} privacy={privacy} onFiles={onFiles} />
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
  heic,
  earlierBytes,
  onBack,
}: {
  locale: Locale;
  file: ImageFile;
  /** The result will be a JPG, whatever the size is now. */
  heic?: boolean;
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
          {heic
            ? t.heicToJpg
            : goal?.by === "quality"
              ? t.qualityNote
              : t.eachBubble}{" "}
          {goal?.by === "size" &&
            (file.bytes < goal.bytes
              ? !heic && t.alreadyUnder
              : t.targetIs(targetBubbles(goal.bytes, file.bytes)))}
        </Caption>
        <Actions>
          <Button onClick={start}>{t.run}</Button>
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

interface ResultProps {
  locale: Locale;
  file: ImageFile;
  resultBytes: number;
  changes?: Changes;
  /** Size of the result before this one, which is not lost. */
  earlierBytes?: number;
  onDownload?: () => void;
  onBack?: () => void;
}

export function DonePanel({
  locale,
  file,
  resultBytes,
  goal,
  changes,
  noQuality,
  earlierBytes,
  onDownload,
  onSetSize,
  onBack,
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
      {resultBytes < file.bytes ? (
        <>
          <QuantityGrid filled={share.left} erasing />
          <Caption>{t.left(share)}</Caption>
        </>
      ) : (
        <p>{t.jpgLarger}</p>
      )}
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
        <BackButton t={t} bytes={earlierBytes} onBack={onBack} />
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
  earlierBytes,
  onDownload,
  onBack,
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
  // Only a HEIC photo can get larger, because it always becomes a JPG.
  const larger = resultBytes >= file.bytes;
  return (
    <StatusSection tone="warning" title={larger ? t.missedLarger : t.missed}>
      <FileName name={file.name} />
      <BeforeAfter t={t} original={original} result={result} />
      <p className="font-bold text-warning desk:text-lead">
        {t.wanted(target)}
      </p>
      {!larger && (
        <QuantityGrid
          filled={share.left - share.over}
          over={share.over}
          erasing
        />
      )}
      <Caption>
        {larger && t.jpgLarger}{" "}
        {smallest ? t.smallest : !larger && t.missedWhy(share)}
      </Caption>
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
        <BackButton t={t} bytes={earlierBytes} onBack={onBack} />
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
