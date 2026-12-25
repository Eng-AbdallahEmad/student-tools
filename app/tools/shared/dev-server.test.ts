import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";
import type { UserConfig } from "vite";

import config from "../../../vite.config";

/** Packages that the app loads with import("…"), from the code itself. */
function loadedLater(): string[] {
  const files = readdirSync("app", { recursive: true, encoding: "utf8" });
  const found = files
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\./.test(file))
    .flatMap((file) => [
      ...readFileSync(join("app", file), "utf8").matchAll(
        /\bimport\("([^."][^"]*)"\)/g,
      ),
    ])
    .map(([, name]) => name);
  return [...new Set(found)];
}

// Vite prepares packages when it starts. One that it finds later gets a new
// address, and an open page then asks for the old one: "504 (Outdated Optimize
// Dep)". So every package that loads later has to be on the list.
test("the development server knows every package that loads later", async () => {
  const serve = config as unknown as (env: {
    command: "serve";
    mode: string;
  }) => UserConfig | Promise<UserConfig>;
  const { optimizeDeps } = await serve({
    command: "serve",
    mode: "development",
  });
  expect(loadedLater().sort()).toEqual([
    "client-zip",
    "pdfjs-dist/legacy/build/pdf.mjs",
  ]);
  expect(optimizeDeps?.include).toEqual(expect.arrayContaining(loadedLater()));
  // Vite does not look into workers, and only they use this one.
  expect(optimizeDeps?.include).toContain("pdf-lib");
  // This one has to stay its own unmodified file.
  expect(optimizeDeps?.include).not.toContain("libheif-js");
});
