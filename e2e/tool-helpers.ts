import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Page } from "@playwright/test";

import type { Locale } from "../app/i18n/locales";
import { toolPath } from "../app/site/paths";
import { previewUrl } from "./servers";

// What the tests of every image tool need.

export const fixture = (name: string) =>
  readFileSync(join("e2e/fixtures", name));

export const image = (name: string, buffer = fixture("photo.jpg")) => ({
  name,
  mimeType: "application/octet-stream",
  buffer,
});

export const input = (page: Page) => page.locator("main input[type=file]");
export const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });
export const title = (page: Page, name: string) =>
  page.getByRole("heading", { level: 2, name });
export const row = (page: Page, index: number) =>
  page.getByRole("list", { name: "Images" }).getByRole("listitem").nth(index);

/** Opens a tool, and collects every request that could carry a file. */
export async function openTool(
  page: Page,
  slug: string,
  locale: Locale = "en",
) {
  await page.goto(previewUrl + toolPath(locale, slug), {
    waitUntil: "networkidle",
  });
  const sent: string[] = [];
  const asked: string[] = [];
  page.context().on("request", (request) => {
    const url = new URL(request.url());
    if (["blob:", "data:"].includes(url.protocol)) return;
    asked.push(url.pathname);
    if (
      request.method() !== "GET" ||
      request.postData() !== null ||
      url.origin !== previewUrl ||
      url.search !== ""
    ) {
      sent.push(request.url());
    }
  });
  return { sent, asked };
}

export async function save(page: Page, name: string | RegExp) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button(page, name).click(),
  ]);
  return {
    name: download.suggestedFilename(),
    data: readFileSync(await download.path()),
  };
}

/** Opens a file in the page: dimensions, and some pixels by their share. */
export async function look(
  page: Page,
  file: Buffer,
  points: [number, number][] = [],
) {
  return page.evaluate(
    async ([base64, places]) => {
      const response = await fetch(`data:;base64,${base64}`);
      const bitmap = await createImageBitmap(await response.blob());
      const { width, height } = bitmap;
      const context = new OffscreenCanvas(width, height).getContext("2d")!;
      context.drawImage(bitmap, 0, 0);
      const pixels = places.map(([x, y]) => [
        ...context.getImageData(x * width, y * height, 1, 1).data,
      ]);
      return { width, height, pixels };
    },
    [file.toString("base64"), points] as const,
  );
}
