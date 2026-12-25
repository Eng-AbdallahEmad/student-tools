import type { ReactNode } from "react";

import { Actions, Button, FileButton } from "../../components/button";
import { DropArea } from "../../components/drop-area";
import { Icon, type IconName } from "../../components/icon";
import { QuantityGrid } from "../../components/quantity-grid";
import { StatusSection } from "../../components/sheet-section";
import { formatBytes, formatSizes } from "../../site/format-bytes";
import type { Problem } from "./image-file";
import {
  accept as usualTypes,
  Caption,
  FileLine,
  megapixels,
  Size,
  type FilesHandler,
  type ImageFile,
} from "./image-parts";
import type { ImageText } from "./image-text";
import type { OverLimit } from "./limits";
import { excessBubbles } from "./quantity";

// The panels for one image that look the same in every image tool. They only
// show what they are given.

/** The notice that the license of the HEIC decoder asks for. */
export function DecoderCredits({ t }: { t: ImageText }) {
  return (
    <>
      {t.decoder}{" "}
      <a
        href="/licenses/libheif.txt"
        className="inline-flex min-h-11 items-center font-bold text-line underline underline-offset-6 hover:text-action-strong hover:decoration-2"
      >
        {t.license}
      </a>
    </>
  );
}

/** Where the student chooses files, before there is one. */
export function FirstChoice({
  t,
  label = t.choose,
  drop = t.drop,
  privacy,
  icon = "image",
  accept = usualTypes,
  multiple = true,
  onFiles,
}: {
  t: Pick<ImageText, "choose" | "drop">;
  label?: string;
  drop?: string;
  privacy: string;
  icon?: IconName;
  accept?: string;
  multiple?: boolean;
  onFiles?: FilesHandler;
}) {
  return (
    <>
      <DropArea label={drop} onFiles={onFiles}>
        <FileButton
          icon={icon}
          accept={accept}
          multiple={multiple}
          onFiles={onFiles}
        >
          {label}
        </FileButton>
      </DropArea>
      <p className="flex gap-2 text-note desk:hidden">
        <span className="-ms-1 mt-0.5 text-line">
          <Icon name="device" small />
        </span>
        {privacy}
      </p>
    </>
  );
}

/** One hundred bubbles and one number for work that has a real percent. */
export function ProgressFigure({
  t,
  label,
  position,
  percent,
  noGrid,
}: {
  t: Pick<ImageText, "progress">;
  label: string;
  /** Which image of several it is. */
  position?: string;
  percent: number;
  /** For work that is not about the size of a file. */
  noGrid?: boolean;
}) {
  const done = Math.min(100, Math.max(0, Math.floor(percent)));
  const figure = (
    <p className="figure text-figure desk:text-figure-lg">
      <bdi dir="ltr">{done}%</bdi>
    </p>
  );
  return (
    <>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={done}
        aria-valuetext={`${position ? `${position}. ` : ""}${t.progress(done)}`}
      >
        {noGrid ? figure : <QuantityGrid filled={done} />}
      </div>
      {!noGrid && figure}
    </>
  );
}

export function WorkingPanel({
  t,
  file,
  percent,
  onCancel,
}: {
  t: ImageText;
  file: ImageFile;
  percent: number;
  onCancel?: () => void;
}) {
  return (
    <StatusSection tone="working" title={t.working}>
      <FileLine name={file.name} size={formatBytes(file.bytes)} />
      <ProgressFigure t={t} label={t.working} percent={percent} />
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
export function BackButton({
  t,
  bytes,
  onBack,
}: {
  t: ImageText;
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

export function TooLargePanel({
  t,
  file,
  over,
  accept = usualTypes,
  multiple = true,
  onFiles,
}: {
  t: ImageText;
  file: ImageFile;
  over: OverLimit;
  accept?: string;
  multiple?: boolean;
  onFiles?: FilesHandler;
}) {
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
        <FileButton
          icon="image"
          accept={accept}
          multiple={multiple}
          onFiles={onFiles}
        >
          {t.chooseOther}
        </FileButton>
      </Actions>
      <Caption>{t.notMade}</Caption>
    </StatusSection>
  );
}

/** Everything else that can stop a tool, with what helps. */
export function ProblemPanel({
  t,
  file,
  problem,
  current,
  accept = usualTypes,
  multiple = true,
  onBack,
  onDownload,
  onTryAgain,
  onFiles,
  children,
}: {
  t: ImageText;
  file: ImageFile;
  problem: Problem;
  /** The result that was there before this work. It is never lost. */
  current?: {
    bytes: number;
    /** False when the original was the best version. */
    canDownload: boolean;
  };
  accept?: string;
  multiple?: boolean;
  onBack?: () => void;
  onDownload?: () => void;
  /** Only when the same file may work the next time. */
  onTryAgain?: () => void;
  onFiles?: FilesHandler;
  /** More actions, after the others. */
  children?: ReactNode;
}) {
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
            multiple={multiple}
            onFiles={onFiles}
          >
            {t.chooseOther}
          </FileButton>
        )}
        {children}
      </Actions>
      <Caption>{current ? t.currentKept : t.notMade}</Caption>
    </StatusSection>
  );
}
