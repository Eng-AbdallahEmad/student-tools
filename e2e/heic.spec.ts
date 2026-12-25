import { expect, test, type Page } from "@playwright/test";

import { expectOnFirstScreen } from "./every-size";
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

// HEIC photos in the tools that save them as JPG. convert.spec.ts tests the
// decoder itself: colors, turned photos and the browser's own decoder.

const heic = fixture("iphone.heic"); // 239 KB, 1512×850
const jpgNote = "The type changed from HEIC to JPG.";
const before = "HEIC photos are saved as JPG.";
const isDecoder = (path: string) => path.includes("libheif");
const isJpg = (data: Buffer) => data.readUInt16BE(0) === 0xffd8;
const cropped = (page: Page) => page.getByRole("application").locator("img");

test.describe("compress", () => {
  const start = (page: Page) => button(page, "Compress image");

  test("a HEIC photo gets under the target, as a JPG", async ({ page }) => {
    const { sent, asked } = await openTool(page, "image-compress");
    await page.getByRole("radio", { name: "Under 200 KB" }).check();
    await input(page).setInputFiles(image("IMG_1.HEIC", heic));
    await expect(page.getByText(before)).toBeVisible();
    expect(asked.filter(isDecoder)).toEqual([]);
    await start(page).click();
    await expect(page.getByText(jpgNote)).toBeVisible();
    await expect(page.getByText("Under 200 KB, as requested")).toBeVisible();

    const { name, data } = await save(page, "Download image");
    expect(name).toBe("IMG_1-compressed.jpg");
    expect(isJpg(data)).toBe(true);
    expect(data.length).toBeLessThan(200_000);
    expect(asked.filter(isDecoder)).toHaveLength(1);
    expect(sent).toEqual([]);
  });

  test("one that is already small enough becomes a JPG too, and nothing says smaller", async ({
    page,
  }) => {
    await openTool(page, "image-compress");
    await input(page).setInputFiles(image("IMG_1.HEIC", heic));
    await expect(page.getByText(before)).toBeVisible();
    await expect(page.getByText("already under the target")).toHaveCount(0);
    await start(page).click();
    await expect(title(page, "The image is ready")).toBeVisible();
    await expect(page.getByText(jpgNote)).toBeVisible();
    await expect(
      page.getByText("The JPG is larger than the HEIC original"),
    ).toBeVisible();
    await expect(page.locator("main").getByText(/% smaller/)).toHaveCount(0);

    const { data } = await save(page, "Download image");
    expect(isJpg(data)).toBe(true);
    expect(data.length).toBeGreaterThan(heic.length);
    expect(data.length).toBeLessThan(500_000);
    expect(await look(page, data)).toMatchObject({ width: 1512, height: 850 });
  });

  test("in a batch, a small HEIC becomes a JPG and a small JPG stays", async ({
    page,
  }) => {
    await openTool(page, "image-compress");
    await input(page).setInputFiles([
      image("شاطئ.heic", heic),
      image("small.jpg", fixture("iphone.jpg")),
      image("photo.jpg"),
    ]);
    await expect(page.getByText(before)).toBeVisible();
    await button(page, "Compress 3 images").click();
    await expect(title(page, "3 images are ready")).toBeVisible();
    await expect(row(page, 0)).toContainText(jpgNote);
    await expect(row(page, 1)).toContainText("Already under the target size");
    const files = unzip((await save(page, "Download 3 images as a ZIP")).data);
    expect(files.map(({ name }) => name)).toEqual([
      "شاطئ-compressed.jpg",
      "small.jpg",
      "photo-compressed.jpg",
    ]);
    expect(isJpg(files[0].data)).toBe(true);
  });

  test("a decoder that does not arrive can be tried again", async ({
    page,
  }) => {
    await page.route("**/libheif*", (route) => route.abort());
    await openTool(page, "image-compress");
    await input(page).setInputFiles(image("a.heic", heic));
    await start(page).click();
    await expect(page.getByRole("alert")).toHaveText(
      "The tool did not finish loading",
    );
    await page.unroute("**/libheif*");
    await button(page, "Try again").click();
    await expect(title(page, "The image is ready")).toBeVisible();
  });
});

test.describe("resize", () => {
  const width = (page: Page) =>
    page.getByRole("textbox", { name: "Width", exact: true });

  test("a HEIC photo gets new dimensions, as a JPG", async ({ page }) => {
    const { sent, asked } = await openTool(page, "image-resize");
    await input(page).setInputFiles(image("IMG_1.HEIC", heic));
    await expect(page.getByText("The dimensions are 1512×850.")).toBeVisible();
    await expect(page.getByText(before)).toBeVisible();
    await width(page).fill("756");
    expect(asked.filter(isDecoder)).toEqual([]);
    await button(page, "Resize image").click();
    await expect(page.getByText(jpgNote)).toBeVisible();
    const { name, data } = await save(page, "Download image");
    expect(name).toBe("IMG_1-756x425.jpg");
    expect(isJpg(data)).toBe(true);
    expect(await look(page, data)).toMatchObject({ width: 756, height: 425 });
    expect(asked.filter(isDecoder)).toHaveLength(1);
    expect(sent).toEqual([]);
  });

  test("one that has the dimensions already still becomes a JPG", async ({
    page,
  }) => {
    await openTool(page, "image-resize");
    await input(page).setInputFiles(image("IMG_1.HEIC", heic));
    await width(page).fill("1512");
    await button(page, "Resize image").click();
    await expect(page.getByText(jpgNote)).toBeVisible();
    const { name, data } = await save(page, "Download image");
    expect(name).toBe("IMG_1-1512x850.jpg");
    expect(isJpg(data)).toBe(true);
  });
});

test("crop: a HEIC photo opens in the editor, and the result is a JPG", async ({
  page,
}) => {
  const { sent, asked } = await openTool(page, "image-crop");
  expect(asked.filter(isDecoder)).toEqual([]);
  await input(page).setInputFiles(
    image("مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_final_v7.heic", heic),
  );
  await expect(cropped(page)).toBeVisible();
  await page.getByRole("radio", { name: "Square" }).check();
  await button(page, "Crop image").click();
  await expect(page.getByText(jpgNote)).toBeVisible();
  await expectOnFirstScreen(page, page.getByText(jpgNote));
  await expectOnFirstScreen(page, button(page, "Download image"));
  const { name, data } = await save(page, "Download image");
  expect(name).toMatch(/final_v7-cropped\.jpg$/);
  expect(isJpg(data)).toBe(true);
  expect(await look(page, data)).toMatchObject({ width: 850, height: 850 });
  expect(sent).toEqual([]);
});

for (const [slug, run] of [
  ["image-compress", "Compress image"],
  ["image-resize", "Resize image"],
  ["image-crop", "Crop image"],
]) {
  test(`${slug}: offers HEIC files, and loads no decoder for the others`, async ({
    page,
  }) => {
    const { asked } = await openTool(page, slug);
    await expect(input(page)).toHaveAttribute("accept", /image\/heic.*\.heic/);
    await input(page).setInputFiles(image("photo.jpg"));
    if (slug === "image-resize") {
      await page.getByRole("radio", { name: "50%" }).check();
    }
    if (slug === "image-crop") {
      await expect(cropped(page)).toBeVisible();
      await page.getByRole("radio", { name: "Square" }).check();
    }
    await button(page, run).click();
    await expect(title(page, "The image is ready")).toBeVisible();
    await expect(page.getByText(jpgNote)).toHaveCount(0);
    expect(asked.filter(isDecoder)).toEqual([]);
    await expect(page.getByRole("link", { name: "License" })).toBeVisible();
  });
}
