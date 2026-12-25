import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { toolPath } from "../app/site/paths";
import { transparentPng } from "./png";
import { previewUrl } from "./servers";
import { unzip } from "./unzip";

// What happens when something goes wrong, or when the student changes their
// mind. A finished result is never lost, and a message is always true.

const fixture = (name: string) => readFileSync(join("e2e/fixtures", name));
const image = (name: string, buffer = fixture("photo.jpg")) => ({
  name,
  mimeType: "image/jpeg",
  buffer,
});
const input = (page: Page) => page.locator("main input[type=file]");
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });
const title = (page: Page, name: string) =>
  page.getByRole("heading", { level: 2, name });
const row = (page: Page, index: number) =>
  page.getByRole("list", { name: "Images" }).getByRole("listitem").nth(index);

const open = (page: Page) =>
  page.goto(previewUrl + toolPath("en", "image-compress"), {
    waitUntil: "networkidle",
  });

async function save(page: Page, name: string | RegExp) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button(page, name).click(),
  ]);
  return readFileSync(await download.path());
}

/** Code for the worker, before its own. It can depend on which worker it is. */
async function patchWorkers(page: Page, code: (count: number) => string) {
  let count = 0;
  await page.route("**/assets/worker-*.js", async (route) => {
    const response = await route.fetch();
    count += 1;
    const body = `${code(count)};${await response.text()}`;
    await route.fulfill({ response, body });
  });
}
const noCanvas = `OffscreenCanvas.prototype.getContext = () => null`;

async function otherSize(page: Page, kilobytes: string) {
  await page.getByRole("radio", { name: "Other size" }).check();
  await page.getByRole("textbox", { name: "Under" }).fill(kilobytes);
}

/** A photo that is smaller, but not under its target. */
async function missTarget(page: Page) {
  await open(page);
  await otherSize(page, "40");
  await input(page).setInputFiles(image("photo.jpg"));
  await button(page, "Compress image").click();
  await expect(page.getByText("Target: under 40 KB")).toBeVisible();
}

test("a browser without Intl.Segmenter can use the tool", async ({ page }) => {
  await page.addInitScript(() => {
    delete (Intl as { Segmenter?: unknown }).Segmenter;
  });
  await open(page);
  await input(page).setInputFiles([
    image("مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_الدكتور_final_v7.jpg"),
    image("b.jpg"),
  ]);
  await button(page, "Compress 2 images").click();
  await expect(title(page, "2 images are ready")).toBeVisible();
  const files = unzip(await save(page, "Download 2 images as a ZIP"));
  expect(files).toHaveLength(2);
});

test("a browser that misses both still gets the clear message", async ({
  page,
}) => {
  await page.addInitScript(() => {
    delete (Intl as { Segmenter?: unknown }).Segmenter;
  });
  await patchWorkers(page, () => "delete self.OffscreenCanvas");
  await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  await button(page, "Compress image").click();
  await expect(page.getByRole("alert")).toHaveText("This browser is too old");
});

test("a finished version stays when a smaller one fails", async ({ page }) => {
  await missTarget(page);
  const finished = await save(page, /^Download image/);

  await page.route("**/assets/worker-*.js", (route) => route.abort());
  await button(page, "Make it smaller, with less clarity").click();
  await expect(page.getByRole("alert")).toHaveText(
    "The tool did not finish loading",
  );
  await expect(page.getByText("The image was not compressed")).toHaveCount(0);
  expect((await save(page, /^Download image, /)).equals(finished)).toBe(true);

  await button(page, /^Back to the .* version$/).click();
  await expect(page.getByText("Target: under 40 KB")).toBeVisible();
  expect((await save(page, /^Download image, /)).equals(finished)).toBe(true);

  // Trying again still works from there.
  await page.unroute("**/assets/worker-*.js");
  await button(page, "Make it smaller, with less clarity").click();
  await expect(title(page, "This version is less clear")).toBeVisible();
});

test("after a missed target, the same image can get another target", async ({
  page,
}) => {
  await missTarget(page);
  const finished = await save(page, /^Download image/);
  await button(page, "Change the target size").click();
  await expect(page.getByText("photo", { exact: true }).first()).toBeVisible();

  // The finished version is not lost by looking at the question again.
  await button(page, /^Back to the .* version$/).click();
  expect((await save(page, /^Download image, /)).equals(finished)).toBe(true);

  await button(page, "Change the target size").click();
  await page.getByRole("radio", { name: "Under 500 KB" }).check();
  await button(page, "Compress image").click();
  await expect(page.getByText("Under 500 KB, as requested")).toBeVisible();
});

test("a new target that fails does not lose the finished version", async ({
  page,
}) => {
  await missTarget(page);
  const finished = await save(page, /^Download image/);
  await button(page, "Change the target size").click();
  await page.getByRole("radio", { name: "Under 500 KB" }).check();
  await patchWorkers(page, () => noCanvas);
  await button(page, "Compress image").click();
  await expect(page.getByRole("alert")).toBeVisible();
  expect((await save(page, /^Download image, /)).equals(finished)).toBe(true);
});

test("after a missed target, another image can be chosen", async ({ page }) => {
  await missTarget(page);
  await button(page, "Compress another image").click();
  await input(page).setInputFiles(image("next.jpg"));
  await expect(button(page, "Compress image")).toBeVisible();
});

test("a file that disappears is not called damaged, and can come back", async ({
  page,
}, testInfo) => {
  const paths = ["1.jpg", "2.jpg", "3.jpg"].map((name) =>
    testInfo.outputPath(name),
  );
  for (const path of paths) writeFileSync(path, fixture("photo.jpg"));
  await open(page);
  await input(page).setInputFiles(paths);
  await expect(button(page, "Compress 3 images")).toBeVisible();
  await page.waitForTimeout(500); // The first bytes are read by now.

  renameSync(paths[1], `${paths[1]}.away`);
  await button(page, "Compress 3 images").click();
  await expect(title(page, "Images ready: 2 of 3")).toBeVisible();
  await expect(row(page, 1)).toContainText("The file could not be read.");

  renameSync(`${paths[1]}.away`, paths[1]);
  await button(page, "Compress the remaining image").click();
  await expect(title(page, "3 images are ready")).toBeVisible();
});

test("a good image that does not fit in memory is not called damaged", async ({
  page,
}) => {
  await patchWorkers(
    page,
    () => `self.createImageBitmap = () => Promise.reject(new DOMException("", "InvalidStateError"));
      const open = OffscreenCanvas.prototype.getContext;
      OffscreenCanvas.prototype.getContext = function (...args) {
        return this.width > 1 ? null : open.apply(this, args);
      }`,
  );
  await open(page);
  await input(page).setInputFiles(image("photo.jpg"));
  await button(page, "Compress image").click();
  await expect(page.getByRole("alert")).toHaveText("The compression stopped");
  await expect(button(page, "Try again")).toBeVisible();
});

for (const [name, code] of [
  [
    "a large canvas gets no memory",
    `const open = OffscreenCanvas.prototype.getContext;
     OffscreenCanvas.prototype.getContext = function (...args) {
       return this.width > 1 ? null : open.apply(this, args);
     }`,
  ],
  ["even a tiny canvas gets no memory", noCanvas],
] as const) {
  test(`one image stops and the others finish: ${name}`, async ({ page }) => {
    // Only the worker of the second image, as on a phone that is low on memory.
    await patchWorkers(page, (count) => (count === 2 ? code : ""));
    await open(page);
    await input(page).setInputFiles([
      image("1.jpg"),
      image("2.jpg"),
      image("3.jpg"),
      image("4.jpg"),
    ]);
    await button(page, "Compress 4 images").click();
    await expect(title(page, "Images ready: 3 of 4")).toBeVisible();
    await expect(page.getByText("This browser is too old")).toHaveCount(0);
    await expect(row(page, 1)).toContainText("The compression stopped.");
    await button(page, "Compress the remaining image").click();
    await expect(title(page, "4 images are ready")).toBeVisible();
  });
}

test.describe("answers that come too late", () => {
  /** Holds back every call of a method, until the page calls release(). */
  const hold = (page: Page, method: "Blob.arrayBuffer" | "Response.blob") => {
    const [owner, name] = method.split(".");
    return page.addInitScript(`{
      const read = ${owner}.prototype.${name};
      const gate = new Promise((resolve) => { window.release = resolve; });
      ${owner}.prototype.${name} = async function () {
        await gate;
        return read.call(this);
      };
    }`);
  };
  const release = (page: Page) =>
    page.evaluate(() => (window as unknown as { release(): void }).release());

  test("a small file is checked before it is called ready", async ({
    page,
  }) => {
    await hold(page, "Blob.arrayBuffer");
    await open(page);
    await input(page).setInputFiles(
      image("notes.jpg", Buffer.from("just text, no image")),
    );
    await button(page, "Compress image").click();
    await page.waitForTimeout(500);
    await expect(
      title(page, "The image is already under the target size"),
    ).toHaveCount(0);
    await release(page);
    await expect(page.getByRole("alert")).toHaveText(
      "This type of file is not supported",
    );
  });

  test("a problem of the old file never appears over the next one", async ({
    page,
  }) => {
    await hold(page, "Blob.arrayBuffer");
    await open(page);
    await input(page).setInputFiles(image("old.jpg", Buffer.from("no image")));
    await button(page, "Compress image").click();
    await button(page, "Cancel").click();
    await input(page).setInputFiles(image("new.jpg"));
    await release(page);
    await page.waitForTimeout(500);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByText("new", { exact: true }).first()).toBeVisible();
  });

  test("a ZIP that is ready too late is not saved", async ({ page }) => {
    await hold(page, "Response.blob");
    await open(page);
    await input(page).setInputFiles([image("a.jpg"), image("b.jpg")]);
    await button(page, "Compress 2 images").click();
    let downloads = 0;
    page.on("download", () => (downloads += 1));
    await button(page, "Download 2 images as a ZIP").click();
    await button(page, "Compress other images").click();
    await release(page);
    await page.waitForTimeout(500);
    expect(downloads).toBe(0);
  });
});

test.describe("quality does not apply to a transparent image", () => {
  const note = "Quality does not apply to transparent images.";
  async function setQuality(page: Page, percent: string) {
    await page.getByRole("radio", { name: "Other size" }).check();
    await button(page, "Set a quality").click();
    await page.getByRole("slider").fill(percent);
  }

  test("one image: no claim, and a size instead", async ({ page }) => {
    await open(page);
    await setQuality(page, "30");
    await input(page).setInputFiles(
      image("logo.png", transparentPng(900, 900)),
    );
    await button(page, "Compress image").click();
    await expect(title(page, "The image is ready")).toBeVisible();
    await expect(page.getByText("30% quality")).toHaveCount(0);
    await expect(page.getByText(note)).toBeVisible();

    await button(page, "Set a size").click();
    await expect(page.getByRole("textbox", { name: "Under" })).toBeVisible();
    await expect(button(page, "Compress image")).toBeVisible();
    await button(page, /^Back to the .* version$/).click();
    await expect(title(page, "The image is ready")).toBeVisible();
  });

  test("an image that did not get smaller says it too", async ({ page }) => {
    await open(page);
    await setQuality(page, "30");
    await input(page).setInputFiles(image("logo.png", fixture("logo.png")));
    await button(page, "Compress image").click();
    await expect(title(page, "The image did not get smaller")).toBeVisible();
    await expect(page.getByText(note)).toBeVisible();
    await button(page, "Set a size").click();
    await expect(page.getByRole("textbox", { name: "Under" })).toBeVisible();
  });

  test("several images: the row says it, and nothing is lost", async ({
    page,
  }) => {
    await open(page);
    await setQuality(page, "30");
    await input(page).setInputFiles([
      image("photo.jpg"),
      image("logo.png", transparentPng(900, 900)),
    ]);
    await button(page, "Compress 2 images").click();
    await expect(button(page, "Download 2 images as a ZIP")).toBeVisible();
    await expect(page.getByText("At 30% quality, as requested")).toHaveCount(0);
    await expect(row(page, 1)).toContainText(note);
    await expect(row(page, 0)).not.toContainText(note);

    await button(page, "Set a size").click();
    await button(page, "Back to the earlier result").click();
    await expect(button(page, "Download 2 images as a ZIP")).toBeVisible();

    await button(page, "Set a size").click();
    await page.getByRole("textbox", { name: "Under" }).fill("300");
    await button(page, "Compress 2 images").click();
    await expect(
      page.getByText("Every finished image is under 300 KB"),
    ).toBeVisible();
  });
});

test("the keyboard keeps its place between size and quality", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("radio", { name: "Other size" }).check();
  await button(page, "Set a quality").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("slider")).toBeVisible();
  await expect(button(page, "Set a size")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Set a quality")).toBeFocused();
});

test("a JPG with stray bytes between its parts is accepted", async ({
  page,
}) => {
  const photo = fixture("photo.jpg");
  const firstEnd = 4 + photo.readUInt16BE(4);
  const stray = Buffer.concat([
    photo.subarray(0, firstEnd),
    Buffer.alloc(2),
    photo.subarray(firstEnd),
  ]);
  await open(page);
  await input(page).setInputFiles(image("scan.jpg", stray));
  await button(page, "Compress image").click();
  await expect(title(page, "The image is ready")).toBeVisible();
});
