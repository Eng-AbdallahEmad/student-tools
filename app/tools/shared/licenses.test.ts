import { readFileSync } from "node:fs";

import { expect, test } from "vitest";

import { notice, noticeText } from "../../../scripts/pdf-licenses.mjs";

const read = (path: string) =>
  readFileSync(path, "utf8").replaceAll("\r\n", "\n");

test("the license notice belongs to the decoder that is installed", () => {
  const { version } = JSON.parse(
    read("node_modules/libheif-js/package.json"),
  ) as { version: string };
  const notice = read("public/licenses/libheif.txt");
  expect(notice).toContain(`libheif-js ${version}.`);
  expect(
    notice.endsWith(read("node_modules/libheif-js/libheif-wasm/LICENSE")),
  ).toBe(true);
});

test("the notice of the PDF tools belongs to the installed packages", () => {
  // After an update: node scripts/pdf-licenses.mjs
  expect(read(notice)).toBe(noticeText());
});
