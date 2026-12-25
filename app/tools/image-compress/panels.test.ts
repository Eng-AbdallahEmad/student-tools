import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import {
  ChosenPanel,
  DonePanel,
  TargetMissedPanel,
  TooLargePanel,
} from "./panels";

const KB = 1024;
const MB = 1024 * KB;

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
        targetBytes,
      }),
    );
    const checked = html.match(/<input[^>]*checked=""[^>]*>/g) ?? [];
    expect(checked).toHaveLength(1);
    expect(checked[0]).toContain(`value="${targetBytes}"`);
  });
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
    expect(sizes).toEqual(["48 MB", "1024.4 KB", "1024 KB", "1024.4 KB"]);
  });

  test("a result just under a 1 MB target", () => {
    const sizes = sizesIn(
      renderToStaticMarkup(
        createElement(DonePanel, {
          locale: "ar",
          file: { name: "a.jpg", bytes: 48 * MB },
          resultBytes: 1023.7 * KB,
          targetBytes: MB,
        }),
      ),
    );
    expect(sizes).toEqual(["48 MB", "1023.7 KB", "1024 KB"]);
  });

  test("a file 400 bytes over a 50 MB limit", () => {
    const sizes = sizesIn(
      renderToStaticMarkup(
        createElement(TooLargePanel, {
          locale: "ar",
          file: { name: "a.jpg", bytes: 50 * MB + 400 },
          limitBytes: 50 * MB,
        }),
      ),
    );
    expect(sizes).toEqual(["51200.4 KB", "51200 KB"]);
  });

  test("a chosen file beside the size choices", () => {
    const sizes = sizesIn(
      renderToStaticMarkup(
        createElement(ChosenPanel, {
          locale: "ar",
          file: { name: "a.jpg", bytes: MB + 400 },
          targetBytes: MB,
        }),
      ),
    );
    expect(sizes).toEqual(["200 KB", "500 KB", "1024 KB", "1024.4 KB"]);
  });
});
