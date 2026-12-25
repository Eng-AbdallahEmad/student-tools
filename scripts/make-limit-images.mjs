// Makes the large images of the phone test, once, in limit-images/. They are
// made here and not on the phone, because a weak phone could fail at that and
// never reach the compressor.
import { existsSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";

import { chromium } from "@playwright/test";

export const limitFolder = "limit-images";
const list = join(limitFolder, "images.json");

const pixelSteps = [12, 24, 36, 50, 64, 80, 108, 150, 200];
const byteSteps = [10, 25, 50, 75, 100];

export async function makeLimitImages() {
  if (existsSync(list)) {
    const steps = JSON.parse(await readFile(list, "utf8"));
    if (steps.every(({ file }) => existsSync(join(limitFolder, file)))) return;
  }
  await mkdir(limitFolder, { recursive: true });
  console.log("Making the large test images. This happens only once.");

  // Chrome posts each image to this server, because it is too large to pass on.
  const server = createServer(async (request, response) => {
    if (request.method === "POST") {
      const parts = [];
      for await (const part of request) parts.push(part);
      const name = new URL(request.url, "http://localhost").pathname.slice(1);
      await writeFile(join(limitFolder, name), Buffer.concat(parts));
    }
    response.setHeader("Content-Type", "text/html");
    response.end("<!doctype html><title>images</title>");
  }).listen(4196);

  const browser = await chromium.launch({ channel: "chrome" });
  const make = async (page, series, label, width, height) => {
    const file =
      series === "pixels" ? `pixels-${label}.jpg` : `bytes-${label}.png`;
    if (!existsSync(join(limitFolder, file))) {
      await page.evaluate(draw, { width, height, file });
    }
    const { size } = await stat(join(limitFolder, file));
    console.log(file, `${width}x${height}`, `${(size / 1e6).toFixed(1)} MB`);
    return {
      file,
      series,
      label: `${label} ${series === "pixels" ? "MP" : "MB"}`,
      pixels: width * height,
      bytes: size,
    };
  };
  const makeSeries = async (labels, one) => {
    const page = await browser.newPage();
    await page.goto("http://localhost:4196/");
    const steps = [];
    for (const label of labels) steps.push(await one(page, label));
    return steps;
  };
  try {
    const steps = await Promise.all([
      makeSeries(pixelSteps, (page, megapixels) => {
        const height = Math.round(Math.sqrt((megapixels * 1e6 * 3) / 4));
        const width = Math.round((height * 4) / 3);
        return make(page, "pixels", megapixels, width, height);
      }),
      // Noise in PNG needs 3 bytes for each pixel, so these files are heavy but
      // their dimensions stay small. This series is about the file size only.
      makeSeries(byteSteps, (page, megabytes) => {
        const side = Math.ceil(Math.sqrt((megabytes * 1e6) / 3));
        return make(page, "bytes", megabytes, side, side);
      }),
    ]);
    await writeFile(list, JSON.stringify(steps.flat(), null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

/** Runs in Chrome. JPG: a page with writing and grain. PNG: only noise. */
async function draw({ width, height, file }) {
  const heavy = file.endsWith(".png");
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { alpha: false });
  // PNG finds noise that repeats inside a row, so there the tile is a full row.
  const across = heavy ? width : 1024;
  const tile = new OffscreenCanvas(across, 1024);
  const noise = new ImageData(across, 1024);
  for (let i = 0; i < noise.data.length; i += 65536) {
    crypto.getRandomValues(noise.data.subarray(i, i + 65536));
  }
  for (let i = 3; i < noise.data.length; i += 4) {
    noise.data[i] = heavy ? 255 : 26;
  }
  tile.getContext("2d").putImageData(noise, 0, 0);

  const light = context.createLinearGradient(0, 0, width, height);
  light.addColorStop(0, "#e8e2d4");
  light.addColorStop(1, "#7d8a92");
  context.fillStyle = light;
  context.fillRect(0, 0, width, height);
  context.fillStyle = context.createPattern(tile, "repeat");
  context.fillRect(0, 0, width, height);
  if (!heavy) {
    const line = Math.round(width / 80);
    context.fillStyle = "#1d2230";
    context.font = `${line}px Arial`;
    for (let y = line * 2; y < height; y += line * 1.8) {
      context.fillText(
        "واجب الإحصاء: Question 3, P(X > 2) = 0.4821 and more writing",
        line,
        y,
      );
    }
  }
  const blob = await canvas.convertToBlob(
    heavy ? { type: "image/png" } : { type: "image/jpeg", quality: 0.92 },
  );
  await fetch(`/${file}`, { method: "POST", body: blob });
  canvas.width = 0;
}
