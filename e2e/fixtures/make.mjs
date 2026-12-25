// Makes the image fixtures of the tests in Chrome. Run it only to change them:
// node e2e/fixtures/make.mjs
// Nothing here is a real photo, and the GPS position is made up.
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const folder = dirname(fileURLToPath(import.meta.url));
const server = createServer((_, response) => {
  response.setHeader("Content-Type", "text/html");
  response.end("<!doctype html><title>fixtures</title>");
}).listen(4197);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.goto("http://localhost:4197/");

const images = await page.evaluate(async () => {
  function paper(width, height, noise) {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    const light = context.createLinearGradient(0, 0, width, height);
    light.addColorStop(0, "#e8e2d4");
    light.addColorStop(1, "#8b969c");
    context.fillStyle = light;
    context.fillRect(0, 0, width, height);
    const grain = new OffscreenCanvas(256, 256);
    const dots = new ImageData(256, 256);
    let seed = 7;
    for (let i = 0; i < dots.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      dots.data.fill(seed % 256, i, i + 3);
      dots.data[i + 3] = noise;
    }
    grain.getContext("2d").putImageData(dots, 0, 0);
    context.fillStyle = context.createPattern(grain, "repeat");
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#1d2230";
    context.font = "28px Arial";
    for (let y = height * 0.4; y < height * 0.75; y += 44) {
      context.fillText("واجب الإحصاء: Question 3, P(X > 2) = 0.4821", 60, y);
    }
    return { canvas, context };
  }
  const bytes = async (canvas, type, quality) => {
    const blob = await canvas.convertToBlob({ type, quality });
    return [...new Uint8Array(await blob.arrayBuffer())];
  };

  const photo = paper(2000, 1500, 60).canvas;
  const screenshot = paper(800, 600, 25).canvas;

  // A logo: transparent around the circle.
  const logo = new OffscreenCanvas(1400, 1400);
  const round = logo.getContext("2d");
  round.beginPath();
  round.arc(700, 700, 650, 0, 7);
  round.clip();
  round.drawImage(paper(1400, 1400, 0).canvas, 0, 0);

  // As an iPhone saves a portrait photo: on its side, in Display P3.
  const side = new OffscreenCanvas(800, 600);
  const p3 = side.getContext("2d", { colorSpace: "display-p3" });
  p3.fillStyle = "color(display-p3 0.3 0.7 0.3)";
  p3.fillRect(0, 0, 400, 600);
  p3.fillStyle = "color(display-p3 0.2 0.3 0.7)";
  p3.fillRect(400, 0, 400, 600);

  return {
    "photo.jpg": await bytes(photo, "image/jpeg", 0.92),
    "photo.webp": await bytes(paper(1000, 750, 60).canvas, "image/webp", 0.9),
    "screenshot.png": await bytes(screenshot, "image/png"),
    "logo.png": await bytes(logo, "image/png"),
    "iphone.jpg": await bytes(side, "image/jpeg", 1),
  };
});
await browser.close();
server.close();

/** EXIF with orientation 6 (turn right) and a GPS position. */
function exif() {
  const tiff = Buffer.alloc(8 + 2 + 2 * 12 + 4 + 2 + 4 * 12 + 4 + 48);
  let at = tiff.write("II*\0", 0, "latin1");
  at = tiff.writeUInt32LE(8, at);
  const entry = (tag, type, count, value) => {
    at = tiff.writeUInt16LE(tag, at);
    at = tiff.writeUInt16LE(type, at);
    at = tiff.writeUInt32LE(count, at);
    if (typeof value === "string") tiff.write(value, at, "latin1");
    else tiff.writeUInt32LE(value, at);
    at += 4;
  };
  at = tiff.writeUInt16LE(2, at);
  entry(0x0112, 3, 1, 6);
  entry(0x8825, 4, 1, 38);
  at = tiff.writeUInt32LE(0, at);
  at = tiff.writeUInt16LE(4, at);
  entry(1, 2, 2, "N\0");
  entry(2, 5, 3, 92);
  entry(3, 2, 2, "E\0");
  entry(4, 5, 3, 116);
  at = tiff.writeUInt32LE(0, at);
  for (const degrees of [10, 20]) {
    for (const part of [degrees, 1, 11, 1, 12, 1]) {
      at = tiff.writeUInt32LE(part, at);
    }
  }
  const body = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
}

for (const [name, data] of Object.entries(images)) {
  let file = Buffer.from(data);
  if (name === "iphone.jpg") {
    file = Buffer.concat([file.subarray(0, 2), exif(), file.subarray(2)]);
  }
  writeFileSync(join(folder, name), file);
  console.log(name, file.length);
}
