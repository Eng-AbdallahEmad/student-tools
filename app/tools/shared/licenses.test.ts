import { readFileSync } from "node:fs";

import { expect, test } from "vitest";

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
