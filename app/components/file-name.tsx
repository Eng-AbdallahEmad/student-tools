import { Fragment } from "react";

import { nameRuns, shortenStem, splitExtension } from "./split-file-name";

function Name({ text }: { text: string }) {
  return nameRuns(text).map(({ text: run, keep, ltr }, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {ltr ? (
        <bdi dir="ltr" className="whitespace-nowrap">
          {run}
        </bdi>
      ) : keep ? (
        <span className="whitespace-nowrap">{run}</span>
      ) : (
        run
      )}
    </Fragment>
  ));
}

/**
 * A file name of any length and language. The extension has its own box at the
 * start of the line, so mixed names cannot hide it. The name keeps its own
 * direction but starts beside the box.
 */
export function FileName({ name }: { name: string }) {
  const { stem, extension } = splitExtension(name);
  const phone = shortenStem(stem, 44);
  const wide = shortenStem(stem, 90);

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
        {phone === stem ? (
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
