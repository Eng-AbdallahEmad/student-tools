import { Fragment } from "react";

import {
  nameRuns,
  shortenStem,
  splitExtension,
  splitForLine,
} from "./split-file-name";

/**
 * A line may not break after the "-" in "101-final". Only the letters beside it
 * are held together, so a run that is wider than the page can still break. A box
 * around the whole run would do that too, but the browser then puts it on the
 * wrong side of the word before it.
 */
const unbroken = (run: string) =>
  run.split(/([^_-](?:[_-]+[^_-](?![^_-]))*[_-]+[^_-])/).map((piece, index) =>
    index % 2 === 1 ? (
      <span key={index} className="whitespace-nowrap">
        {piece}
      </span>
    ) : (
      piece
    ),
  );

/** Not inside "v2.1" or between a bracket and its word. */
const canBreak = (before: string | undefined, after: string) =>
  before !== undefined && !/[.([]$/.test(before) && !/^[.,)\]]/.test(after);

function Name({ text, oneLine }: { text: string; oneLine?: boolean }) {
  return nameRuns(text).map(({ text: run, keep, ltr }, index, runs) => (
    <Fragment key={index}>
      {/* Breaks a line even where the rest of the text may not wrap. */}
      {!oneLine && canBreak(runs[index - 1]?.text, run) && <wbr />}
      {ltr ? (
        <bdi dir="ltr" className={oneLine ? "whitespace-nowrap" : undefined}>
          {oneLine ? run : unbroken(run)}
        </bdi>
      ) : keep ? (
        <span className={oneLine ? "whitespace-nowrap" : undefined}>
          {oneLine ? run : unbroken(run)}
        </span>
      ) : oneLine ? (
        run
      ) : (
        // Browsers do not break after "_", so they would cut a word instead.
        (run.match(/[^_]+_*|_+/g) ?? []).map((word, at) => (
          <Fragment key={at}>
            {at > 0 && <wbr />}
            {word}
          </Fragment>
        ))
      )}
    </Fragment>
  ));
}

/** One line in any width. Only the start gets cut, so the end stays visible. */
function OneLine({ stem }: { stem: string }) {
  const { start, end } = splitForLine(stem);
  return (
    <>
      <span
        aria-hidden="true"
        dir="auto"
        className="flex min-w-0 whitespace-pre"
      >
        <span className="min-w-0 truncate whitespace-pre">
          <Name text={start} oneLine />
        </span>
        {end && (
          <span className="max-w-full shrink-0 truncate whitespace-pre">
            <Name text={end} oneLine />
          </span>
        )}
      </span>
      <bdi className="sr-only">{stem}</bdi>
    </>
  );
}

/** What a phone shows of a name that may wrap. */
export const phoneStem = (name: string) =>
  shortenStem(splitExtension(name).stem, 44);

/**
 * A file name of any length and language. The extension has its own box at the
 * start of the line, so mixed names cannot hide it. The name keeps its own
 * direction but starts beside the box.
 */
export function FileName({
  name,
  fit = "short",
}: {
  name: string;
  /**
   * short: loses words from its middle and may wrap. row: the same, but wide
   * screens do not show more of it. line: never wraps, for places above the
   * main button. whole: nothing is left out.
   */
  fit?: "short" | "row" | "line" | "whole";
}) {
  const { stem, extension } = splitExtension(name);
  const phone = fit === "whole" ? stem : phoneStem(name);
  const wide = fit === "row" ? phone : shortenStem(stem, 90);

  return (
    <span className="flex min-w-0 items-start gap-2 text-small desk:text-body">
      {extension && (
        <bdi
          dir="ltr"
          className="min-w-10 shrink-0 bg-tint px-1.5 text-center text-note font-bold text-line desk:mt-0.5"
        >
          {extension}
        </bdi>
      )}
      <span className="min-w-0 text-start wrap-anywhere">
        {fit === "line" ? (
          <OneLine stem={stem} />
        ) : phone === stem ? (
          <bdi>
            <Name text={stem} />
          </bdi>
        ) : (
          <>
            <bdi aria-hidden="true" className="desk:hidden">
              <Name text={phone} />
            </bdi>
            <bdi aria-hidden="true" className="hidden desk:inline">
              <Name text={wide} />
            </bdi>
            <bdi className="sr-only">{stem}</bdi>
          </>
        )}
      </span>
    </span>
  );
}
