import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Download, type Page } from "@playwright/test";

import { toolPath } from "../app/site/paths";
import { previewUrl } from "./servers";

const tool = previewUrl + toolPath("en", "image-compress");
const fixture = (name: string) => join("e2e/fixtures", name);
const input = (page: Page) => page.locator("main input[type=file]");
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });
const title = (page: Page, name: string) =>
  page.getByRole("heading", { level: 2, name });

async function open(page: Page, url = tool) {
  await page.goto(url, { waitUntil: "networkidle" });
}

async function compress(page: Page, name: string, target = "Under 500 KB") {
  await page.getByRole("radio", { name: target }).check();
  await input(page).setInputFiles(fixture(name));
  await button(page, "Compress image").click();
}

async function save(page: Page, name: string | RegExp = "Download image") {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button(page, name).click(),
  ]);
  return download;
}

const bytesOf = async (download: Download) =>
  readFileSync(await download.path());

/** Opens a downloaded image in the page: dimensions and some pixels. */
async function look(page: Page, file: Buffer, points: [number, number][] = []) {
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

/** Changes the worker before it starts, to act like another browser. */
async function patchWorker(page: Page, code: string) {
  await page.route("**/assets/worker-*.js", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: `${code};${await response.text()}` });
  });
}

test("a photo becomes smaller than the target, and never leaves the page", async ({
  page,
}) => {
  await open(page);
  const requests: string[] = [];
  page.context().on("request", (request) => {
    const url = new URL(request.url());
    if (["blob:", "data:"].includes(url.protocol)) return;
    expect(request.method()).toBe("GET");
    expect(request.postData()).toBeNull();
    expect(url.origin).toBe(previewUrl);
    expect(url.search).toBe("");
    requests.push(url.pathname);
  });
  await compress(page, "photo.jpg");
  await expect(title(page, "The image is ready")).toBeVisible();
  const download = await save(page);

  expect(download.suggestedFilename()).toBe("photo-compressed.jpg");
  const file = await bytesOf(download);
  expect(file.length).toBeLessThan(500_000);
  expect(file.length).toBeGreaterThan(300_000);
  expect((await look(page, file)).width).toBeGreaterThanOrEqual(1600);
  // The page asks only for its own code and fonts.
  for (const path of requests) {
    expect(path).toMatch(/^\/assets\/[\w-]+\.(js|woff2)$/);
  }
});

test("a portrait iPhone photo keeps its rotation and colors, not its GPS", async ({
  page,
}) => {
  const original = readFileSync(fixture("iphone.jpg")).toString("latin1");
  expect(original).toContain("Exif");
  expect(original).toContain("ICC_PROFILE");

  await open(page);
  await page.getByRole("radio", { name: "Other size" }).check();
  await button(page, "Set a quality").click();
  await page.getByRole("slider").fill("95");
  await input(page).setInputFiles(fixture("iphone.jpg"));
  await button(page, "Compress image").click();
  await expect(page.getByText("At 95% quality, as requested")).toBeVisible();
  const file = await bytesOf(await save(page));

  const text = file.toString("latin1");
  for (const trace of ["Exif", "GPS", "http://ns.adobe.com"]) {
    expect(text).not.toContain(trace);
  }
  const { width, height, pixels } = await look(page, file, [
    [0.5, 0.25],
    [0.5, 0.75],
  ]);
  expect([width, height]).toEqual([600, 800]);
  // Display P3 (0.3, 0.7, 0.3) and (0.2, 0.3, 0.7) in sRGB, from the matrices
  // of both color spaces. Without the conversion, red would be 77 and 51.
  const expected = [
    [0, 182, 60],
    [38, 77, 184],
  ];
  pixels.forEach((pixel, index) =>
    expected[index].forEach((value, channel) =>
      expect(Math.abs(pixel[channel] - value)).toBeLessThanOrEqual(6),
    ),
  );
});

test.describe("the type of the result", () => {
  test("a PNG without transparency becomes JPG, and the page says so", async ({
    page,
  }) => {
    await open(page);
    await compress(page, "screenshot.png");
    await expect(
      page.getByText("The type changed from PNG to JPG."),
    ).toBeVisible();
    const download = await save(page);
    expect(download.suggestedFilename()).toBe("screenshot-compressed.jpg");
    expect((await look(page, await bytesOf(download))).width).toBe(800);
  });

  test("a transparent PNG stays PNG and only gets smaller dimensions", async ({
    page,
  }) => {
    await open(page);
    await compress(page, "logo.png", "Under 200 KB");
    await button(page, /^Download image/).waitFor();
    await expect(page.getByText("The type changed")).toHaveCount(0);
    const download = await save(page, /^Download image/);
    expect(download.suggestedFilename()).toBe("logo-compressed.png");
    const { width, pixels } = await look(page, await bytesOf(download), [
      [0, 0],
    ]);
    expect(width).toBeLessThan(1400);
    expect(width).toBeGreaterThanOrEqual(1200);
    expect(pixels[0][3]).toBe(0);
  });

  test("WebP stays WebP", async ({ page }) => {
    await open(page);
    await compress(page, "photo.webp", "Under 200 KB");
    const download = await save(page, /^Download image/);
    expect(download.suggestedFilename()).toBe("photo-compressed.webp");
    expect((await bytesOf(download)).toString("latin1", 8, 12)).toBe("WEBP");
  });

  test("WebP becomes JPG where the browser cannot save WebP", async ({
    page,
  }) => {
    await patchWorker(
      page,
      `const save = OffscreenCanvas.prototype.convertToBlob;
       OffscreenCanvas.prototype.convertToBlob = function (options) {
         return save.call(this, options.type === "image/webp" ? {} : options);
       }`,
    );
    await open(page);
    await compress(page, "photo.webp", "Under 200 KB");
    await expect(
      page.getByText("The type changed from WEBP to JPG."),
    ).toBeVisible();
    const download = await save(page, /^Download image/);
    expect(download.suggestedFilename()).toBe("photo-compressed.jpg");
  });
});

test("an image under the target is kept, whatever its type", async ({
  page,
}) => {
  await open(page);
  await compress(page, "photo.webp", "Under 500 KB");
  await expect(
    title(page, "The image is already under the target size"),
  ).toBeVisible();
  await expect(button(page, /Download/)).toHaveCount(0);
  await button(page, "Compress another image").click();
  await expect(input(page)).toBeVisible();
});

test("a missed target offers less clarity, with a way back", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("radio", { name: "Other size" }).check();
  await page.getByRole("textbox", { name: "Under" }).fill("٤٠");
  await input(page).setInputFiles(fixture("photo.jpg"));
  await button(page, "Compress image").click();
  await expect(page.getByText("Target: under 40 KB")).toBeVisible();

  await button(page, "Make it smaller, with less clarity").click();
  await expect(title(page, "This version is less clear")).toBeFocused();
  const previews = page.locator("main figure img");
  await expect(previews).toHaveCount(2);
  for (const preview of await previews.all()) {
    await expect
      .poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(640);
  }
  const small = await bytesOf(await save(page, /^Download the less clear/));
  const { height } = await look(page, small);
  expect(height).toBeGreaterThanOrEqual(750);

  await button(page, /^Back to the/).click();
  const current = await bytesOf(await save(page, /^Download image/));
  expect(current.length).toBeGreaterThan(small.length);
  expect((await look(page, current)).height).toBeGreaterThanOrEqual(1200);
});

test("a missing number is asked for, not guessed", async ({ page }) => {
  await open(page);
  await input(page).setInputFiles(fixture("photo.jpg"));
  await page.getByRole("radio", { name: "Other size" }).check();
  await button(page, "Compress image").click();

  const field = page.getByRole("textbox", { name: "Under" });
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("alert")).toHaveText(
    "A whole number from 10 to 50000.",
  );
  await field.fill("300");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await button(page, "Compress image").click();
  await expect(page.getByText("Under 300 KB, as requested")).toBeVisible();
});

test("works with the keyboard only, and says what happens", async ({
  page,
}) => {
  await open(page);
  await input(page).setInputFiles(fixture("photo.jpg"));
  await expect(title(page, "Image")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Compress image")).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(title(page, "The image is ready")).toBeFocused();
  await expect(
    page.getByRole("status").filter({ hasText: /The size is now \d+\sKB/ }),
  ).toHaveCount(1);
  await page.keyboard.press("Tab");
  await expect(button(page, "Download image")).toBeFocused();
});

test("cancel ends a worker that never answers", async ({ page }) => {
  await patchWorker(
    page,
    "OffscreenCanvas.prototype.convertToBlob = () => { for (;;); }",
  );
  await open(page);
  await compress(page, "photo.jpg");
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expect.poll(() => page.workers().length).toBe(1);
  await button(page, "Cancel").click();

  await expect(button(page, "Compress image")).toBeVisible();
  await expect.poll(() => page.workers().length).toBe(0);
});

test.describe("problems have a clear message, never a frozen page", () => {
  for (const [name, code] of [
    ["OffscreenCanvas", "delete self.OffscreenCanvas"],
    [
      "its encoder",
      "delete OffscreenCanvas.prototype.convertToBlob",
    ],
    ["a 2D canvas", "OffscreenCanvas.prototype.getContext = () => null"],
  ]) {
    test(`a browser without ${name} in the worker`, async ({ page }) => {
      await patchWorker(page, code);
      await open(page);
      await compress(page, "photo.jpg");
      await expect(page.getByRole("alert")).toHaveText(
        "This browser is too old",
      );
      await expect(page.getByText("Chrome 111, Safari 16.4")).toBeVisible();
      await expect(page.locator("[data-ad-slot]")).toHaveCount(0);
    });
  }

  test("a lost connection, and then trying again", async ({ page }) => {
    await page.route("**/assets/worker-*.js", (route) => route.abort());
    await open(page);
    await compress(page, "photo.jpg");
    await expect(page.getByRole("alert")).toHaveText(
      "The tool did not finish loading",
    );
    await page.unroute("**/assets/worker-*.js");
    await button(page, "Try again").click();
    await expect(title(page, "The image is ready")).toBeVisible();
  });

  const photo = readFileSync(fixture("photo.jpg"));
  for (const [name, buffer, message] of [
    ["empty.jpg", Buffer.alloc(0), "The file is empty"],
    [
      "really-a-pdf.jpg",
      Buffer.from("%PDF-1.7 not an image"),
      "This type of file is not supported",
    ],
    [
      "cut.jpg",
      photo.subarray(0, photo.length * 0.6),
      "The image could not be opened",
    ],
  ] as const) {
    test(name, async ({ page }) => {
      await open(page);
      await input(page).setInputFiles({ name, mimeType: "image/jpeg", buffer });
      const start = button(page, "Compress image");
      if (name === "cut.jpg") await start.click();
      await expect(page.getByRole("alert")).toHaveText(message);
      await input(page).setInputFiles(fixture("photo.jpg"));
      await expect(start).toBeVisible();
    });
  }

  test("a dropped file is checked too", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page);
    const data = await page.evaluateHandle(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(["just text, no image"], "notes.txt"));
      return transfer;
    });
    const area = page.locator("div", { hasText: /^Drop images here/ }).last();
    await area.dispatchEvent("drop", { dataTransfer: data });
    await expect(page.getByRole("alert")).toHaveText(
      "This type of file is not supported",
    );
  });
});

for (const state of ["empty", "chosen", "other size", "quality"]) {
  test(`the main button is on the first screen of a phone, ${state}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 660 });
    await open(page, previewUrl + toolPath("ar", "image-compress"));
    if (state !== "empty") {
      await input(page).setInputFiles(fixture("photo.jpg"));
    }
    if (state === "other size" || state === "quality") {
      await page.getByRole("radio", { name: "حجم آخر" }).check();
    }
    if (state === "quality") await button(page, "تحديد الجودة").click();
    await page.evaluate(() => window.scrollTo(0, 0));
    const main =
      state === "empty"
        ? page.locator("main label:has([type=file])")
        : button(page, "ضغط الصورة");
    const box = await main.boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(660);
  });
}

for (const locale of ["ar", "en"] as const) {
  for (const name of [
    "واجب_الإحصاء_صفحة_1_IMG_20261214.jpg",
    "مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_الدكتور_final_v7.jpeg",
    "WhatsAppBusinessDocumentScannerProfessionalExport20261214093512.png",
    "المستنداتالجامعيةالنهائيةللفصلالدراسيالثاني.webp",
  ]) {
    test(`${locale}: ${name} takes one line in "Other size"`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 660 });
      await open(page, previewUrl + toolPath(locale, "image-compress"));
      await input(page).setInputFiles({
        name,
        mimeType: "image/jpeg",
        buffer: readFileSync(fixture("photo.jpg")),
      });
      await page
        .getByRole("radio", { name: locale === "ar" ? "حجم آخر" : "Other size" })
        .check();
      for (const by of ["size", "quality"]) {
        if (by === "quality") {
          await button(
            page,
            locale === "ar" ? "تحديد الجودة" : "Set a quality",
          ).click();
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        const main = await button(
          page,
          locale === "ar" ? "ضغط الصورة" : "Compress image",
        ).boundingBox();
        expect(main!.y + main!.height).toBeLessThanOrEqual(660);
      }

      const [stem, extension] = name.split(".");
      const box = page.getByText(extension, { exact: true });
      await expect(box).toBeInViewport({ ratio: 1 });
      const shown = page.locator("main [aria-hidden=true][dir=auto]");
      const line = await shown.boundingBox();
      expect(line!.height).toBeLessThan(30);
      // The end tells versions apart, so nothing of it may be cut.
      const end = shown.locator("> span").last();
      const text = (await end.innerText()).replaceAll("\u200d", "");
      expect(text.length).toBeGreaterThanOrEqual(4);
      expect(stem.endsWith(text)).toBe(true);
      expect(
        await end.evaluate((span) => span.scrollWidth - span.clientWidth),
      ).toBeLessThanOrEqual(0);
      await expect(page.locator("bdi.sr-only", { hasText: stem })).toHaveCount(
        1,
      );
    });
  }
}
