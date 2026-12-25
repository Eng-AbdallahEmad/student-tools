import { readFileSync } from "node:fs";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { expect, test } from "vitest";

import { drawPdf, readPdf } from "../../../e2e/read-pdf";
import { writePdf } from "./document";
import { layoutOf, turned } from "./plan";

/** Four corners with four colors, on an image that is wider than high. */
async function colors(): Promise<Blob> {
  const canvas = createCanvas(400, 200);
  const context = canvas.getContext("2d");
  ["#f00", "#0f0", "#00f", "#ff0"].forEach((color, index) => {
    context.fillStyle = color;
    context.fillRect((index % 2) * 200, Math.floor(index / 2) * 100, 200, 100);
  });
  return new Blob([new Uint8Array(await canvas.encode("jpeg", 95))]);
}

/** The corners of a page: top left, top right, bottom left, bottom right. */
function corners(pixels: Buffer, width: number, height: number) {
  const at = (x: number, y: number) => {
    const start = (Math.floor(y * height) * width + Math.floor(x * width)) * 4;
    const [red, green, blue] = pixels.subarray(start, start + 3);
    if (red > 200 && green > 200 && blue > 200) return "white";
    if (red > 128 && green > 128) return "yellow";
    return red > 128 ? "red" : green > 128 ? "green" : "blue";
  };
  return [at(0.2, 0.2), at(0.8, 0.2), at(0.2, 0.8), at(0.8, 0.8)].join(" ");
}

test("every turn shows the image as the page promised", async () => {
  const jpg = await colors();
  const size = { width: 400, height: 200 };
  const bytes = await writePdf(
    [0, 1, 2, 3].map((turns) => ({
      jpg,
      turns,
      layout: layoutOf(turned(size, turns), "image"),
    })),
  );
  const pages = await readPdf(bytes);
  expect(pages.map(({ size: [width, height] }) => width > height)).toEqual([
    true,
    false,
    true,
    false,
  ]);
  const drawn = await drawPdf(bytes);
  const shown = drawn.map((pixels, index) => {
    const { page } = layoutOf(turned(size, index), "image");
    const width = Math.floor(page.width * 1.5);
    return corners(pixels, width, pixels.length / 4 / width);
  });
  expect(shown).toEqual([
    "red green blue yellow",
    "blue red yellow green",
    "yellow blue green red",
    "green yellow red blue",
  ]);
});

test("the margins stay white", async () => {
  const jpg = await colors();
  const layout = layoutOf({ width: 400, height: 200 }, "a4-margins");
  const bytes = await writePdf([{ jpg, turns: 0, layout }]);
  const [pixels] = await drawPdf(bytes);
  const width = Math.floor(841.89 * 1.5);
  const row = pixels.subarray(
    Math.floor(300 * 1.5) * width * 4,
    (Math.floor(300 * 1.5) + 1) * width * 4,
  );
  const white = (x: number) =>
    row.subarray(x * 4, x * 4 + 3).every((value) => value > 250);
  expect([white(10), white(35)]).toEqual([true, true]);
  expect([white(60), white(width - 60)]).toEqual([false, false]);
  expect(white(width - 35)).toBe(true);
});

test("the JPG goes in as it is, with no name of a program", async () => {
  const jpg = readFileSync("e2e/fixtures/photo.jpg");
  const layout = layoutOf({ width: 2000, height: 1500 }, "a4");
  const bytes = Buffer.from(
    await writePdf([{ jpg: new Blob([jpg]), turns: 0, layout }]),
  );
  expect(bytes.includes(jpg)).toBe(true);
  expect(bytes.length).toBeLessThan(jpg.length + 2000);
  expect(bytes.toString("latin1")).not.toMatch(/pdf-lib|Producer|Creator/);
  expect((await loadImage(jpg)).width).toBe(2000);
});
