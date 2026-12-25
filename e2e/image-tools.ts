import { expect, type Page } from "@playwright/test";

import { button, image, input, openTool, save } from "./tool-helpers";

// One description of each image tool, so that a rule for all of them is tested
// once and runs for all of them.

export interface ToolSteps {
  name: string;
  slug: string;
  files?: ReturnType<typeof image>[];
  /** Answers the question and starts, until there is a first result. */
  first: (page: Page) => Promise<void>;
  /** Opens the question again for the same images. */
  again: (page: Page) => Promise<void>;
  /** A goal that gives another new version. */
  another: (page: Page) => Promise<void>;
  /** A goal for which the original is the result. */
  keepsOriginal: (page: Page) => Promise<void>;
}

const run = (page: Page, name: string | RegExp) => button(page, name).click();
const ready = (page: Page) =>
  expect(button(page, /^Download/).first()).toBeVisible();
const choose = (page: Page, name: string) =>
  page.getByRole("radio", { name, exact: true }).check();

async function typeSize(page: Page, kilobytes: string) {
  await choose(page, "Other size");
  await page.getByRole("textbox", { name: "Under" }).fill(kilobytes);
}
const typeWidth = (page: Page, width: string) =>
  page.getByRole("textbox", { name: "Width", exact: true }).fill(width);

export const compress: ToolSteps = {
  name: "compress",
  slug: "image-compress",
  async first(page) {
    await typeSize(page, "40");
    await run(page, "Compress image");
    await ready(page);
  },
  again: (page) => run(page, "Change the target size"),
  async another(page) {
    await typeSize(page, "300");
    await run(page, "Compress image");
  },
  async keepsOriginal(page) {
    await typeSize(page, "50000");
    await run(page, "Compress image");
    await expect(
      page.getByText("already under the target").first(),
    ).toBeVisible();
  },
};

const resizeWith = (runs: string): Omit<ToolSteps, "name"> => ({
  slug: "image-resize",
  async first(page) {
    await typeWidth(page, "800");
    await run(page, runs);
    await ready(page);
  },
  again: (page) => run(page, "Change the new dimensions"),
  async another(page) {
    await typeWidth(page, "600");
    await run(page, runs);
  },
  async keepsOriginal(page) {
    await typeWidth(page, "2000");
    await run(page, runs);
    await expect(page.getByText("already has these").first()).toBeVisible();
  },
});

export const resize = { name: "resize", ...resizeWith("Resize image") };
export const resizeSeveral = {
  name: "resize, several images",
  ...resizeWith("Resize 2 images"),
  files: [image("a.jpg"), image("b.jpg")],
};

export const convert: ToolSteps = {
  name: "convert",
  slug: "image-convert",
  async first(page) {
    await choose(page, "PNG");
    await run(page, "Convert image");
    await ready(page);
  },
  again: (page) => run(page, "Choose another format"),
  async another(page) {
    await choose(page, "WebP");
    await run(page, "Convert image");
  },
  async keepsOriginal(page) {
    await choose(page, "JPG");
    await run(page, "Convert image");
    await expect(page.getByText("already a JPG").first()).toBeVisible();
  },
};

export const crop: ToolSteps = {
  name: "crop",
  slug: "image-crop",
  async first(page) {
    await expect(page.getByRole("application").locator("img")).toBeVisible();
    await choose(page, "Square");
    await run(page, "Crop image");
    await ready(page);
  },
  again: (page) => run(page, "Change the crop"),
  async another(page) {
    await choose(page, "16:9");
    await run(page, "Crop image");
  },
  // Crop has no such result. It asks for a part when the frame is around all.
  async keepsOriginal(page) {
    await choose(page, "4:3");
    await run(page, "Crop image");
    await expect(page.getByRole("alert")).toContainText("the whole image");
  },
};

export const tools = [compress, resize, resizeSeveral, convert, crop];

export async function start(page: Page, tool: ToolSteps) {
  await openTool(page, tool.slug);
  await input(page).setInputFiles(tool.files ?? [image("photo.jpg")]);
}

/** Saves what is on the page now, whatever the button is called. */
export const saveResult = async (page: Page) =>
  (await save(page, /^Download( image| 2 images)/)).data;
