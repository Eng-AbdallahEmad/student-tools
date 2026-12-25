import { expect, test, type Page } from "@playwright/test";

import { checkEverySize, expectOnFirstScreen } from "./every-size";
import { transparentPng } from "./png";
import {
  button,
  fixture,
  image,
  input,
  look,
  openTool,
  row,
  save,
  title,
} from "./tool-helpers";
import { unzip } from "./unzip";

const open = (page: Page, locale: "ar" | "en" = "en") =>
  openTool(page, "image-convert", locale);
const heic = fixture("iphone.heic");
const isDecoder = (path: string) => path.includes("libheif");

/** The middle color of a small square, which JPG noise does not change. */
const meanColor = (page: Page, file: Buffer, x: number, y: number) =>
  page.evaluate(
    async ([base64, left, top]) => {
      const response = await fetch(`data:;base64,${base64}`);
      const bitmap = await createImageBitmap(await response.blob());
      const context = new OffscreenCanvas(20, 20).getContext("2d")!;
      context.drawImage(bitmap, -left, -top);
      const { data } = context.getImageData(0, 0, 20, 20);
      return [0, 1, 2].map((channel) => {
        let sum = 0;
        for (let at = channel; at < data.length; at += 4) sum += data[at];
        return sum / 400;
      });
    },
    [file.toString("base64"), x, y] as const,
  );

test("a real iPhone photo becomes JPG with the right colors, and never leaves", async ({
  page,
}) => {
  const { sent, asked } = await open(page);
  expect(asked.filter(isDecoder)).toEqual([]);
  await input(page).setInputFiles(image("IMG_0042.HEIC", heic));
  await button(page, "Convert image").click();
  await expect(title(page, "The image is ready")).toBeFocused();
  await expect(page.locator("main dl")).toHaveText("BeforeHEICAfterJPG");

  const { name, data } = await save(page, "Download image");
  expect(name).toBe("IMG_0042.jpg");
  expect(await look(page, data)).toMatchObject({ width: 1512, height: 850 });
  // Display P3 (97, 126, 161) in sRGB, from the matrices of both color spaces.
  const color = await meanColor(page, data, 40, 320);
  [89, 127, 164].forEach((value, channel) =>
    expect(Math.abs(color[channel] - value)).toBeLessThanOrEqual(3),
  );
  expect(data.toString("latin1")).not.toMatch(/Exif|iPhone/);
  expect(asked.filter(isDecoder)).toHaveLength(1);
  expect(sent).toEqual([]);
});

test("a HEIC photo that is turned comes out upright", async ({ page }) => {
  const turned = Buffer.from(heic);
  turned[turned.indexOf("irot", 0, "latin1") + 4] = 3;
  await open(page);
  await input(page).setInputFiles(image("portrait.heic", turned));
  await button(page, "Convert image").click();
  const { data } = await save(page, "Download image");
  expect(await look(page, data)).toMatchObject({ width: 850, height: 1512 });
});

test("the decoder is not loaded for other images", async ({ page }) => {
  const { asked } = await open(page);
  await input(page).setInputFiles(image("photo.webp", fixture("photo.webp")));
  await button(page, "Convert image").click();
  await expect(title(page, "The image is ready")).toBeVisible();
  expect(asked.filter(isDecoder)).toEqual([]);
});

test("a browser with its own HEIC decoder uses it", async ({ page }) => {
  await page.route("**/assets/worker-*.js", async (route) => {
    const response = await route.fetch();
    // Acts like Safari: the browser opens the photo itself.
    const own = `self.createImageBitmap = async () => {
      const canvas = new OffscreenCanvas(300, 200);
      canvas.getContext("2d").fillRect(0, 0, 300, 200);
      return canvas.transferToImageBitmap();
    };`;
    await route.fulfill({ response, body: own + (await response.text()) });
  });
  const { asked } = await open(page);
  await input(page).setInputFiles(image("a.heic", heic));
  await button(page, "Convert image").click();
  const { data } = await save(page, "Download image");
  expect(await look(page, data)).toMatchObject({ width: 300, height: 200 });
  expect(asked.filter(isDecoder)).toEqual([]);
});

test("a decoder that does not arrive can be tried again", async ({ page }) => {
  await page.route("**/libheif*", (route) => route.abort());
  await open(page);
  await input(page).setInputFiles(image("a.heic", heic));
  await button(page, "Convert image").click();
  await expect(page.getByRole("alert")).toHaveText(
    "The tool did not finish loading",
  );
  await page.unroute("**/libheif*");
  await button(page, "Try again").click();
  await expect(title(page, "The image is ready")).toBeVisible();
});

test("a damaged HEIC photo has a clear message", async ({ page }) => {
  await open(page);
  await input(page).setInputFiles(image("cut.heic", heic.subarray(0, 20_000)));
  await button(page, "Convert image").click();
  await expect(page.getByRole("alert")).toHaveText(
    "The image could not be opened",
  );
});

test("a transparent background becomes white in JPG, and the page says so", async ({
  page,
}) => {
  await open(page);
  await expect(
    page.getByText("A transparent background becomes white."),
  ).toBeVisible();
  await input(page).setInputFiles(image("logo.png", transparentPng(400, 200)));
  await button(page, "Convert image").click();
  await expect(
    page.getByText("The transparent background is now white"),
  ).toBeVisible();
  const { data } = await save(page, "Download image");
  const { pixels } = await look(page, data, [
    [0.25, 0.5],
    [0.9, 0.5],
  ]);
  expect(pixels[1]).toEqual([255, 255, 255, 255]);
  expect(Math.abs(pixels[0][1] - 90)).toBeLessThanOrEqual(3);

  // The other formats keep it.
  await button(page, "Choose another format").click();
  await page.getByRole("radio", { name: "WebP" }).check();
  await button(page, "Convert image").click();
  const webp = await save(page, "Download image");
  expect(webp.name).toBe("logo.webp");
  expect((await look(page, webp.data, [[0.9, 0.5]])).pixels[0][3]).toBe(0);
});

test("a browser that cannot save WebP says what it saved", async ({ page }) => {
  await page.route("**/assets/worker-*.js", async (route) => {
    const response = await route.fetch();
    const patch = `const keep = OffscreenCanvas.prototype.convertToBlob;
      OffscreenCanvas.prototype.convertToBlob = function (options) {
        return keep.call(this, options.type === "image/webp" ? {} : options);
      };`;
    await route.fulfill({ response, body: patch + (await response.text()) });
  });
  await open(page);
  await page.getByRole("radio", { name: "WebP" }).check();
  await input(page).setInputFiles(image("photo.jpg"));
  await button(page, "Convert image").click();
  await expect(
    page.getByText(
      "This browser cannot save WebP, so the image was saved as JPG.",
    ),
  ).toBeVisible();
});

test("several images of every type, in one ZIP", async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "PNG" }).check();
  await input(page).setInputFiles([
    image("صورة الشاطئ.heic", heic),
    image("logo.png", transparentPng(300, 200)),
    image("really-a-png.jpg", fixture("screenshot.png")),
    image("small.webp", fixture("photo.webp")),
    image("صورة الشاطئ.jpg", fixture("iphone.jpg")),
  ]);
  await button(page, "Convert 5 images").click();
  await expect(title(page, "5 images are ready")).toBeVisible();
  await expect(row(page, 0)).toContainText(
    "The type changed from HEIC to PNG.",
  );
  await expect(row(page, 1)).toContainText("It is already a PNG");
  await expect(row(page, 2)).toContainText("Only the file name was wrong.");

  const files = unzip((await save(page, "Download 5 images as a ZIP")).data);
  expect(files.map(({ name }) => name)).toEqual([
    "صورة الشاطئ.png",
    "logo.png",
    "really-a-png.png",
    "small.png",
    "صورة الشاطئ (2).png",
  ]);
  for (const { data } of files) {
    expect(data.toString("latin1", 1, 4)).toBe("PNG");
  }
  expect(files[2].data.equals(fixture("screenshot.png"))).toBe(true);
});

test("the license of the decoder is one link away", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "License" }).click();
  await expect(page.locator("body")).toContainText("libheif-js 1.23.7");
  await expect(page.locator("body")).toContainText(
    "GNU LESSER GENERAL PUBLIC LICENSE",
  );
});

for (const locale of ["ar", "en"] as const) {
  const run = locale === "ar" ? /^تحويل/ : /^Convert/;
  const long =
    "مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_الدكتور_final_v7.heic";

  test(`${locale}: every step fits every screen`, async ({ page }) => {
    test.setTimeout(60_000);
    await open(page, locale);
    await checkEverySize(page);
    await input(page).setInputFiles(image(long, heic));
    await expectOnFirstScreen(page, button(page, run));
    await checkEverySize(page);
    await button(page, run).click();
    await expect(page.locator("main dl")).toBeVisible();
    await checkEverySize(page);

    await openTool(page, "image-convert", locale);
    await input(page).setInputFiles([
      image(long, heic),
      image("logo.png", transparentPng(300, 200)),
      image("notes.pdf", Buffer.from("%PDF-1.7 not an image")),
      image("a.jpg"),
    ]);
    await expectOnFirstScreen(page, button(page, run));
    await checkEverySize(page);
    await button(page, run).click();
    await expect(button(page, /ZIP/)).toBeVisible();
    await expectOnFirstScreen(page, button(page, /ZIP/));
    await checkEverySize(page);
  });
}
