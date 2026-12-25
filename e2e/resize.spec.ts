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
  openTool(page, "image-resize", locale);
const field = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true });

test("a photo gets the typed width, its own ratio, and stays on the device", async ({
  page,
}) => {
  const { sent } = await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  await expect(page.getByText("The dimensions are 2000×1500.")).toBeVisible();
  await field(page, "Width").fill("١٢٠٠");
  await expect(field(page, "Height")).toHaveValue("900");
  await button(page, "Resize image").click();

  await expect(title(page, "The image is ready")).toBeFocused();
  await expect(page.getByText("1200×900", { exact: true })).toBeVisible();
  const { name, data } = await save(page, "Download image");
  expect(name).toBe("photo-1200x900.jpg");
  expect(await look(page, data)).toMatchObject({ width: 1200, height: 900 });
  expect(sent).toEqual([]);
});

test("a photo that lies on its side is measured as people see it", async ({
  page,
}) => {
  await open(page);
  await input(page).setInputFiles(image("iphone.jpg", fixture("iphone.jpg")));
  await expect(page.getByText("The dimensions are 600×800.")).toBeVisible();
  await field(page, "Height").fill("400");
  await expect(field(page, "Width")).toHaveValue("300");
  await button(page, "Resize image").click();
  const { data } = await save(page, "Download image");
  expect(await look(page, data)).toMatchObject({ width: 300, height: 400 });
});

test("enlarging has a warning before and after", async ({ page }) => {
  await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  const warning = page.getByText("The image will be larger than the original,");
  await field(page, "Width").fill("2000");
  await expect(warning).toHaveCount(0);
  await field(page, "Width").fill("2400");
  await expect(warning).toBeVisible();
  await button(page, "Resize image").click();
  await expect(
    page.getByText("The image is larger than the original"),
  ).toBeVisible();
  const { data } = await save(page, "Download image");
  expect(await look(page, data)).toMatchObject({ width: 2400, height: 1800 });
});

test("without the lock, both sides are free and stretching is announced", async ({
  page,
}) => {
  await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  await field(page, "Width").fill("1000");
  await page.getByRole("checkbox", { name: "Keep the ratio" }).uncheck();
  await expect(field(page, "Height")).toHaveValue("750");
  await expect(page.getByText("will look stretched")).toHaveCount(0);
  await field(page, "Height").fill("1000");
  await expect(page.getByText("will look stretched")).toBeVisible();
  await button(page, "Resize image").click();
  const { data } = await save(page, "Download image");
  expect(await look(page, data)).toMatchObject({ width: 1000, height: 1000 });
});

test("a missing number is asked for, and the result can be changed", async ({
  page,
}) => {
  await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  await button(page, "Resize image").click();
  await expect(field(page, "Width")).toBeFocused();
  await expect(page.getByRole("alert")).toHaveText(
    "A whole number from 1 to 10000.",
  );
  await page.keyboard.type("800");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await button(page, "Resize image").click();
  await expect(page.getByText("800×600", { exact: true })).toBeVisible();

  await button(page, "Change the new dimensions").click();
  await button(page, "Back to the earlier result").click();
  await expect(page.getByText("800×600", { exact: true })).toBeVisible();
  await button(page, "Change the new dimensions").click();
  await page.getByRole("radio", { name: "50%" }).check();
  await button(page, "Resize image").click();
  await expect(page.getByText("1000×750", { exact: true })).toBeVisible();
});

test("the focus stays in the field while a number is typed", async ({
  page,
}) => {
  await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  await page.getByRole("checkbox", { name: "Keep the ratio" }).uncheck();
  await button(page, "Resize image").click();
  await button(page, "Resize image").click();
  await expect(field(page, "Width")).toBeFocused();
  await page.keyboard.type("1200");
  await expect(field(page, "Width")).toHaveValue("1200");
  await expect(field(page, "Height")).toHaveValue("");
  // Asking again leads to the field that is still empty.
  await button(page, "Resize image").click();
  await expect(field(page, "Height")).toBeFocused();
});

test("a very large size keeps its ratio when the lock is turned off", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  await field(page, "Width").fill("10000");
  await page.getByRole("checkbox", { name: "Keep the ratio" }).uncheck();
  await expect(page.getByText("will look stretched")).toHaveCount(0);
  await button(page, "Resize image").click();
  const { data } = await save(page, "Download image");
  const { width, height } = await look(page, data);
  expect(width / height).toBeCloseTo(2000 / 1500, 2);
});

test("several images keep their own ratio and type, in one ZIP", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("radio", { name: "50%" }).check();
  await input(page).setInputFiles([
    image("صفحة 1.jpg"),
    image("logo.png", transparentPng(900, 300)),
    image("cut.jpg", fixture("photo.jpg").subarray(0, 300_000)),
    image("صفحة 1.jpg"),
    image("small.webp", fixture("photo.webp")),
  ]);
  await button(page, "Resize 5 images").click();
  await expect(title(page, "Images ready: 4 of 5")).toBeFocused();
  await expect(row(page, 2)).toContainText("The image could not be opened.");
  await expect(row(page, 1)).toContainText("The dimensions are now 450×150.");

  const { name, data } = await save(page, "Download 4 images as a ZIP");
  expect(name).toBe("images-resized.zip");
  const files = unzip(data);
  expect(files.map((file) => file.name)).toEqual([
    "صفحة 1-1000x750.jpg",
    "logo-450x150.png",
    "صفحة 1-1000x750 (2).jpg",
    "small-500x375.webp",
  ]);
  const logo = await look(page, files[1].data, [
    [0.25, 0.5],
    [0.9, 0.5],
  ]);
  expect(logo.pixels[0]).toEqual([20, 90, 60, 255]);
  expect(logo.pixels[1][3]).toBe(0);
});

test("an image that already has the dimensions is kept", async ({ page }) => {
  await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  await field(page, "Width").fill("2000");
  await button(page, "Resize image").click();
  await expect(
    title(page, "The image already has these dimensions"),
  ).toBeVisible();
  await expect(button(page, /Download/)).toHaveCount(0);
  await expect(button(page, "Resize another image")).toBeVisible();
});

for (const locale of ["ar", "en"] as const) {
  const words =
    locale === "ar"
      ? { run: "تغيير أبعاد الصورة", several: /^تغيير أبعاد 3/, lock: "العرض" }
      : { run: "Resize image", several: /^Resize 3/, lock: "Width" };
  const long =
    "مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_الدكتور_final_v7.jpeg";

  test(`${locale}: every step fits every screen`, async ({ page }) => {
    test.setTimeout(60_000);
    await open(page, locale);
    await checkEverySize(page);
    await input(page).setInputFiles(image(long));
    await field(page, words.lock).fill("9999");
    await expectOnFirstScreen(page, button(page, words.run));
    await checkEverySize(page);
    await button(page, words.run).click();
    await expect(page.locator("main dl")).toBeVisible();
    await checkEverySize(page);

    await openTool(page, "image-resize", locale);
    await input(page).setInputFiles([
      image(long),
      image("WhatsAppBusinessDocumentScannerProfessionalExport2026121409.jpg"),
      image("notes.pdf", Buffer.from("%PDF-1.7 not an image")),
      image("a.jpg"),
    ]);
    await field(page, words.lock).fill("2100");
    await expectOnFirstScreen(page, button(page, words.several));
    await checkEverySize(page);
    await button(page, words.several).click();
    await expect(button(page, /ZIP/)).toBeVisible();
    await expectOnFirstScreen(page, button(page, /ZIP/));
    await checkEverySize(page);
  });
}
