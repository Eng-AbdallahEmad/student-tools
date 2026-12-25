import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import type { BatchItem } from "./batch";
import { firstAnswer } from "./goal";
import { ChosenPanel, DonePanel, TargetMissedPanel } from "./panels";
import { TooLargePanel } from "../shared/image-panels";
import { SeveralDonePanel } from "./several-panels";
import { compressText } from "./text";

const KB = 1000;
const MB = 1000 * KB;

const textOf = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/[\u2066\u2069]/g, "");

/** Every size on the screen, such as "1024.4 KB". */
const sizesIn = (html: string) =>
  [...textOf(html).matchAll(/[\d.]+\u00a0?\s?[KMG]B/g)].map(([size]) =>
    size.replace(/\s/g, " "),
  );

describe("the size question shows the size in use", () => {
  test.each([200 * KB, 500 * KB, 1 * MB])("%i bytes", (targetBytes) => {
    const html = renderToStaticMarkup(
      createElement(ChosenPanel, {
        locale: "ar",
        file: { name: "a.jpg", bytes: 5 * MB },
        answer: { ...firstAnswer, choice: targetBytes },
      }),
    );
    const checked = html.match(/<input[^>]*checked=""[^>]*>/g) ?? [];
    expect(checked).toHaveLength(1);
    expect(checked[0]).toContain(`value="${targetBytes}"`);
  });
});

test("a row never shows a result as the size it had to be under", () => {
  const file = new File([], "a.jpg");
  const html = renderToStaticMarkup(
    createElement(SeveralDonePanel, {
      locale: "ar",
      goal: { by: "size", bytes: 500 * KB },
      items: [499.8, 400].map((size, id): BatchItem => ({
        id,
        file,
        shown: { name: "a.jpg", bytes: 5 * MB },
        check: Promise.resolve({ ok: false, problem: "empty" }),
        state: {
          name: "done",
          version: {
            bytes: size * KB,
            type: "jpg",
            width: 10,
            height: 10,
            original: { width: 10, height: 10 },
            blob: new Blob(),
            changes: {},
          },
        },
      })),
    }),
  );
  expect(sizesIn(html.slice(html.indexOf("<ul")))).toEqual([
    "5 MB",
    "499.8 KB",
    "5 MB",
    "400 KB",
  ]);
});

test("a JPG that is larger than its HEIC original is never called smaller", () => {
  for (const locale of ["ar", "en"] as const) {
    const html = textOf(
      renderToStaticMarkup(
        createElement(TargetMissedPanel, {
          locale,
          file: { name: "a.heic", bytes: 100 * KB },
          resultBytes: 110 * KB,
          targetBytes: 90 * KB,
          changes: { type: { from: "HEIC", to: "JPG" } },
        }),
      ),
    );
    expect(html).toContain(compressText[locale].missedLarger);
    expect(html).toContain(compressText[locale].jpgLarger);
    expect(html).not.toContain(compressText[locale].missed);
  }
});

describe("different sizes never look equal, and share one unit", () => {
  test("a result 400 bytes over a 1 MB target", () => {
    const sizes = sizesIn(
      renderToStaticMarkup(
        createElement(TargetMissedPanel, {
          locale: "ar",
          file: { name: "a.jpg", bytes: 48 * MB },
          resultBytes: MB + 400,
          targetBytes: MB,
        }),
      ),
    );
    expect(sizes).toEqual(["48 MB", "1000.4 KB", "1000 KB", "1000.4 KB"]);
  });

  test("a result just under a 1 MB target", () => {
    const sizes = sizesIn(
      renderToStaticMarkup(
        createElement(DonePanel, {
          locale: "ar",
          file: { name: "a.jpg", bytes: 48 * MB },
          resultBytes: 999.7 * KB,
          goal: { by: "size", bytes: MB },
        }),
      ),
    );
    expect(sizes).toEqual(["48 MB", "999.7 KB", "1000 KB"]);
  });

  test("a file 400 bytes over a 50 MB limit", () => {
    const sizes = sizesIn(
      renderToStaticMarkup(
        createElement(TooLargePanel, {
          t: compressText.ar,
          file: { name: "a.jpg", bytes: 50 * MB + 400 },
          over: { by: "bytes", limit: 50 * MB },
        }),
      ),
    );
    expect(sizes).toEqual(["50000.4 KB", "50000 KB"]);
  });

  test("a chosen file beside the size choices", () => {
    const sizes = sizesIn(
      renderToStaticMarkup(
        createElement(ChosenPanel, {
          locale: "ar",
          file: { name: "a.jpg", bytes: MB + 400 },
          answer: { ...firstAnswer, choice: MB },
        }),
      ),
    );
    expect(sizes).toEqual(["200 KB", "500 KB", "1000 KB", "1000.4 KB"]);
  });
});
