import { locales, type Locale } from "../../../i18n/locales";
import { toolPath } from "../../../site/paths";

/** The empty state is the tool page itself. The others need a file or a result. */
export const previewStates = [
  "chosen",
  "other-size",
  "quality",
  "working",
  "done",
  "target-missed",
  "lower-clarity",
  "kept",
  "not-smaller",
  "error",
  "too-many-pixels",
  "damaged",
  "stopped",
  "smaller-failed",
  "no-quality",
  "several-chosen",
  "several-working",
  "several-done",
  "several-mixed",
  "several-cancelled",
  "several-refused",
  "several-no-quality",
  "several-worst-case",
  // Names and sizes that real files have and good-looking samples do not.
  "worst-case",
] as const;

export type PreviewState = (typeof previewStates)[number];

export function isPreviewState(value: unknown): value is PreviewState {
  return previewStates.some((state) => state === value);
}

export function previewPath(locale: Locale, state: PreviewState): string {
  return `${toolPath(locale, "image-compress")}/preview/${state}`;
}

/** Pages of the preview build only. They never belong in a sitemap. */
export function previewPaths(): string[] {
  return locales.flatMap((locale) =>
    previewStates.map((state) => previewPath(locale, state)),
  );
}
