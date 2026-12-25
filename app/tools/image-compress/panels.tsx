import type { ReactNode } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { ChoiceBubbles } from "../../components/choice-bubbles";
import { DropArea } from "../../components/drop-area";
import { FileName } from "../../components/file-name";
import { Icon } from "../../components/icon";
import { QuantityGrid } from "../../components/quantity-grid";
import {
  NumberedChoices,
  NumberedSection,
  StatusSection,
} from "../../components/sheet-section";
import type { Locale } from "../../i18n/locales";
import { formatBytes, formatSizes } from "../../site/format-bytes";
import { excessBubbles, resultBubbles, targetBubbles } from "./quantity";
import { targetSizes, type TargetBytes } from "./target-size";
import { compressText, type CompressText } from "./text";

// One panel for each state of the tool. They only show what they are given:
// batch 03 adds the compression and decides which panel is on screen.

const accept = "image/jpeg,image/png,image/webp";

export interface ImageFile {
  name: string;
  bytes: number;
}

type FilesHandler = (files: File[]) => void;

/** The page owns the wanted size, so it stays the same in every state. */
interface TargetProps {
  targetBytes: TargetBytes;
  onTargetChange?: (targetBytes: TargetBytes) => void;
}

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

function SizeQuestion({
  t,
  sizeTexts = formatSizes(targetSizes),
  targetBytes,
  onTargetChange,
}: {
  t: CompressText;
  sizeTexts?: string[];
} & TargetProps) {
  const choices = targetSizes.map((bytes, index) => ({
    value: String(bytes),
    label: (
      <>
        {t.under} <br />
        <Size text={sizeTexts[index]} />
      </>
    ),
  }));
  return (
    <NumberedChoices number={1} title={t.size}>
      <ChoiceBubbles
        name="target-size"
        value={targetBytes === null ? "other" : String(targetBytes)}
        onChange={(value) =>
          onTargetChange?.(value === "other" ? null : Number(value))
        }
        choices={[...choices, { value: "other", label: t.otherSize }]}
      />
    </NumberedChoices>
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
  targetBytes,
  onTargetChange,
  onFiles,
}: {
  locale: Locale;
  privacy: string;
  onFiles?: FilesHandler;
} & TargetProps) {
  const t = compressText[locale];
  return (
    <>
      <SizeQuestion
        t={t}
        targetBytes={targetBytes}
        onTargetChange={onTargetChange}
      />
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
  targetBytes,
  onTargetChange,
  onStart,
  onFiles,
}: {
  locale: Locale;
  file: ImageFile;
  onStart?: () => void;
  onFiles?: FilesHandler;
} & TargetProps) {
  const t = compressText[locale];
  const [fileSize, ...sizeTexts] = formatSizes([file.bytes, ...targetSizes]);
  return (
    <>
      <SizeQuestion
        t={t}
        sizeTexts={sizeTexts}
        targetBytes={targetBytes}
        onTargetChange={onTargetChange}
      />
      <NumberedSection number={2} title={t.image}>
        <FileLine name={file.name} size={fileSize} />
        <QuantityGrid filled={100} />
        <Caption>
          {t.eachBubble}{" "}
          {targetBytes !== null &&
            (targetBytes >= file.bytes
              ? t.alreadyUnder
              : t.targetIs(targetBubbles(targetBytes, file.bytes)))}
        </Caption>
        <Actions>
          <Button onClick={onStart}>{t.compress}</Button>
          <FileButton
            variant="secondary"
            accept={accept}
            multiple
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
  targetBytes: number;
  onDownload?: () => void;
}

export function DonePanel({
  locale,
  file,
  resultBytes,
  targetBytes,
  onDownload,
  onAnother,
}: ResultProps & { onAnother?: () => void }) {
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
    <StatusSection tone="success" title={t.done}>
      <FileName name={file.name} />
      <BeforeAfter t={t} original={original} result={result} />
      <p className="flex items-center gap-2 font-bold text-success desk:text-lead">
        <span className="-ms-1">
          <Icon name="check" />
        </span>
        {t.met(target)}
      </p>
      <QuantityGrid filled={share.left} erasing />
      <Caption>{t.left(share)}</Caption>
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
  onDownload,
  onGoSmaller,
}: ResultProps & { onGoSmaller?: () => void }) {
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
      <Caption>{t.missedWhy(share)}</Caption>
      <Actions>
        <Button icon="download" onClick={onDownload}>
          {t.downloadSize(result)}
        </Button>
        <Button variant="caution" onClick={onGoSmaller}>
          {t.goSmaller}
        </Button>
      </Actions>
    </StatusSection>
  );
}

export interface PreviewImage {
  src: string;
  bytes: number;
}

/** Only after the student asks for it. Going back is the main action. */
export function LowerClarityPanel({
  locale,
  current,
  smaller,
  onBack,
  onDownload,
}: {
  locale: Locale;
  current: PreviewImage;
  smaller: PreviewImage;
  onBack?: () => void;
  onDownload?: () => void;
}) {
  const t = compressText[locale];
  const [currentSize, smallerSize] = formatSizes([
    current.bytes,
    smaller.bytes,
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
      <div className="grid gap-2 desk:grid-cols-2 desk:gap-5">
        {versions.map(({ src, size, label, alt }) => (
          <figure key={label}>
            <img
              src={src}
              alt={alt}
              width={640}
              height={230}
              className="block h-auto w-full border-2 border-line"
            />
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
  limitBytes,
  limitNote,
  onFiles,
}: {
  locale: Locale;
  file: ImageFile;
  limitBytes: number;
  /** Shown after the limit. Only the preview build passes one. */
  limitNote?: string;
  onFiles?: FilesHandler;
}) {
  const t = compressText[locale];
  const [fileSize, limit] = formatSizes([file.bytes, limitBytes]);
  return (
    <StatusSection tone="danger" title={t.tooLarge}>
      <FileLine name={file.name} size={fileSize} tooLarge />
      <QuantityGrid
        filled={100}
        excess={excessBubbles(file.bytes, limitBytes)}
      />
      <p>
        {t.limitIs}{" "}
        <strong
          className={
            limitNote
              ? "inline-block border-2 border-dashed border-ink-quiet px-1.5 leading-normal"
              : ""
          }
        >
          <Size text={limit} />
          {limitNote && ` (${limitNote})`}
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
