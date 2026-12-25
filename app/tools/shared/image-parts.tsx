import type { ReactNode } from "react";

import { FileName } from "../../components/file-name";
import type { Changes } from "./image-file";
import type { ImageText } from "./image-text";

// Small pieces that several panels share.

/** The extensions too, because some phones give HEIC photos no type. */
export const accept =
  "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";

export interface ImageFile {
  name: string;
  bytes: number;
}

export type FilesHandler = (files: File[]) => void;

/** A formatted size. Sizes on one screen come from one formatSizes call. */
export function Size({ text, mayWrap }: { text: string; mayWrap?: boolean }) {
  // The unit, or the height, moves to a second line when the text is very large.
  return (
    <bdi dir="ltr" className={mayWrap ? "whitespace-normal" : undefined}>
      {mayWrap ? text.replace("\u00a0", " ").replace("×", "×\u200b") : text}
    </bdi>
  );
}

export function Caption({ children }: { children: ReactNode }) {
  return <p className="text-note text-ink-quiet desk:text-small">{children}</p>;
}

export function FileLine({
  name,
  size,
  tooLarge,
  oneLine,
}: {
  name: string;
  size: string;
  tooLarge?: boolean;
  /** Where the main button has to stay on the first screen. */
  oneLine?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3">
      <FileName name={name} fit={oneLine ? "line" : "short"} />
      <span
        className={`shrink-0 text-small font-bold desk:text-body ${tooLarge ? "text-danger" : ""}`}
      >
        <Size text={size} />
      </span>
    </div>
  );
}

export function ChangeNotes({
  t,
  changes,
}: {
  t: ImageText;
  changes?: Changes;
}) {
  if (!changes) return null;
  const { type, dimensions, capped, whitened } = changes;
  return (
    <>
      {capped && (
        <p className="font-bold text-warning">
          {t.savedAs(capped.now, capped.wanted)}
        </p>
      )}
      {(type || (dimensions && !capped) || whitened) && (
        <p>
          {type && t.newType(type.from, type.to)}{" "}
          {dimensions &&
            !capped &&
            t.newDimensions(dimensions.now, dimensions.before)}{" "}
          {whitened && t.whitened}
        </p>
      )}
    </>
  );
}

export function BeforeAfter({
  t,
  original,
  result,
}: {
  t: ImageText;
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

/** Rounded away from each other, so they never look equal. */
export const megapixels = (pixels: number, round: (value: number) => number) =>
  String(round(pixels / 100_000) / 10);
