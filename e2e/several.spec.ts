import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { toolPath } from "../app/site/paths";
import { previewUrl } from "./servers";
import { unzip } from "./unzip";

const tool = previewUrl + toolPath("en", "image-compress");
const fixture = (name: string) => readFileSync(join("e2e/fixtures", name));
const photo = fixture("photo.jpg");
const image = (name: string, buffer = photo) => ({
  name,
  mimeType: "image/jpeg",
  buffer,
});

const input = (page: Page) => page.locator("main input[type=file]");
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });
const title = (page: Page, name: string) =>
  page.getByRole("heading", { level: 2, name });
const rows = (page: Page) =>
  page.getByRole("list", { name: "Images" }).getByRole("listitem");

const open = (page: Page) => page.goto(tool, { waitUntil: "networkidle" });

async function save(page: Page, name: string | RegExp) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button(page, name).click(),
  ]);
  return {
    name: download.suggestedFilename(),
    data: readFileSync(await download.path()),
  };
}

/** Dimensions of images, as the browser opens them. */
const sizesOf = (page: Page, files: Buffer[]) =>
  page.evaluate(
    (all) =>
      Promise.all(
        all.map(async (base64) => {
          const response = await fetch(`data:;base64,${base64}`);
          const { width, height } = await createImageBitmap(
            await response.blob(),
          );
          return [width, height];
        }),
      ),
    files.map((file) => file.toString("base64")),
  );

/** The most workers that were alive at the same time, and how many there were. */
function watchWorkers(page: Page) {
  const seen = { now: 0, most: 0, total: 0 };
  page.on("worker", (worker) => {
    seen.now += 1;
    seen.total += 1;
    seen.most = Math.max(seen.most, seen.now);
    worker.on("close", () => (seen.now -= 1));
  });
  return seen;
}

test("10 large images, one at a time, and the page stays alive", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  await open(page);
  // 24 MP each, the largest that the tool accepts, with noise like a real photo.
  const large = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(6000, 4000);
    const context = canvas.getContext("2d")!;
    const grain = new OffscreenCanvas(512, 512);
    const dots = new ImageData(512, 512);
    for (let i = 0; i < dots.data.length; i += 65_536) {
      crypto.getRandomValues(dots.data.subarray(i, i + 65_536));
    }
    for (let i = 3; i < dots.data.length; i += 4) dots.data[i] = 90;
    grain.getContext("2d")!.putImageData(dots, 0, 0);
    context.fillStyle = "#cfc8b8";
    context.fillRect(0, 0, 6000, 4000);
    context.fillStyle = context.createPattern(grain, "repeat")!;
    context.fillRect(0, 0, 6000, 4000);
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: 0.8,
    });
    const reader = new FileReader();
    await new Promise((resolve) => {
      reader.onload = resolve;
      reader.readAsDataURL(blob);
    });
    return (reader.result as string).split(",")[1];
  });
  const buffer = Buffer.from(large, "base64");
  expect(buffer.length).toBeGreaterThan(5_000_000);
  expect(buffer.length).toBeLessThan(25_000_000);
  const paths = Array.from({ length: 10 }, (_, index) =>
    testInfo.outputPath(`page-${index + 1}.jpg`),
  );
  for (const path of paths) writeFileSync(path, buffer);

  const workers = watchWorkers(page);
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET" || request.postData()) {
      sent.push(request.url());
    }
  });
  // The longest time in which the page could not draw or answer a touch.
  await page.evaluate(() => {
    const watch = window as unknown as { longest: number };
    watch.longest = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      watch.longest = Math.max(watch.longest, now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  await input(page).setInputFiles(paths);
  await button(page, "Compress 10 images").click();
  await expect(page.getByText("Image 4 of 10", { exact: true })).toBeVisible({
    timeout: 60_000,
  });
  await expect(title(page, "10 images are ready")).toBeFocused({
    timeout: 100_000,
  });
  for (const path of paths) rmSync(path);

  expect(workers).toMatchObject({ most: 1, total: 10 });
  const longest = await page.evaluate(
    () => (window as unknown as { longest: number }).longest,
  );
  expect(longest).toBeLessThan(1500);
  await expect(rows(page)).toHaveCount(10);

  const { name, data } = await save(page, "Download 10 images as a ZIP");
  expect(name).toBe("images-compressed.zip");
  const files = unzip(data);
  expect(files.map((file) => file.name)).toEqual(
    paths.map((_, index) => `page-${index + 1}-compressed.jpg`),
  );
  for (const file of files) expect(file.data.length).toBeLessThan(500_000);
  for (const [width, height] of await sizesOf(page, [files[0].data])) {
    expect(height).toBeGreaterThanOrEqual(1200);
    expect(width / height).toBeCloseTo(1.5, 1);
  }
  expect(sent).toEqual([]);
});

test("a damaged image in the middle does not stop the others", async ({
  page,
}) => {
  await open(page);
  await input(page).setInputFiles([
    image("1.jpg"),
    image("2.jpg"),
    image("3.jpg", photo.subarray(0, photo.length * 0.6)),
    image("4.jpg"),
    image("5.jpg"),
  ]);
  await button(page, "Compress 5 images").click();

  await expect(title(page, "Images ready: 4 of 5")).toBeFocused();
  await expect(rows(page).nth(2)).toContainText(
    "The image could not be opened.",
  );
  await expect(rows(page).getByRole("button")).toHaveCount(4);
  await expect(rows(page).nth(2).getByRole("button")).toHaveCount(0);
  // Trying a damaged file again cannot help.
  await expect(button(page, /remaining/)).toHaveCount(0);
  await expect(page.locator("[data-ad-slot]")).toHaveCount(0);

  const { data } = await save(page, "Download 4 images as a ZIP");
  expect(unzip(data).map(({ name }) => name)).toEqual(
    [1, 2, 4, 5].map((number) => `${number}-compressed.jpg`),
  );
  const one = await save(page, "Download 4.jpg");
  expect(one.name).toBe("4-compressed.jpg");
  expect(one.data.length).toBeLessThan(500_000);
});

test("cancel halfway keeps the finished images, and the rest can go on", async ({
  page,
}) => {
  // The third image never finishes. It is the only one that is 1400 wide.
  await page.route("**/assets/worker-*.js", async (route) => {
    const response = await route.fetch();
    const hang = `const draw = OffscreenCanvasRenderingContext2D.prototype.drawImage;
      OffscreenCanvasRenderingContext2D.prototype.drawImage = function (source, ...rest) {
        if (source.width === 1400) for (;;);
        return draw.call(this, source, ...rest);
      };`;
    await route.fulfill({ response, body: `${hang}${await response.text()}` });
  });
  await open(page);
  const workers = watchWorkers(page);
  await input(page).setInputFiles([
    image("first.jpg"),
    image("second.jpg"),
    image("third.png", fixture("logo.png")),
    image("fourth.jpg"),
  ]);
  await page.getByRole("radio", { name: "Under 200 KB" }).check();
  await button(page, "Compress 4 images").click();
  await expect(page.getByText("Image 3 of 4", { exact: true })).toBeVisible();
  await expect(rows(page).nth(2)).toContainText("Compressing");
  await expect(rows(page).nth(3)).toContainText("Waiting");
  // A finished image can be taken while the others are not ready.
  const early = await save(page, "Download first.jpg");

  await button(page, "Cancel").click();
  await expect(title(page, "Images ready: 2 of 4")).toBeFocused();
  await expect.poll(() => workers.now).toBe(0);
  await expect(rows(page).nth(2)).toContainText("Not compressed");
  await expect(rows(page).nth(3)).toContainText("Not compressed");
  const kept = unzip((await save(page, "Download 2 images as a ZIP")).data);
  expect(kept.map(({ name }) => name)).toEqual([
    "first-compressed.jpg",
    "second-compressed.jpg",
  ]);
  expect(kept[0].data.equals(early.data)).toBe(true);

  await page.unroute("**/assets/worker-*.js");
  const before = workers.total;
  await button(page, "Compress the remaining 2").click();
  await expect(rows(page).getByRole("button")).toHaveCount(4);
  const all = unzip((await save(page, "Download 4 images as a ZIP")).data);
  expect(all).toHaveLength(4);
  expect(all[0].data.equals(kept[0].data)).toBe(true);
  // The finished images are not compressed a second time.
  expect(workers.total - before).toBe(2);
});

test("cancel before the first result goes back to the chosen images", async ({
  page,
}) => {
  await page.route("**/assets/worker-*.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: "for (;;);",
    }),
  );
  await open(page);
  await input(page).setInputFiles([image("a.jpg"), image("b.jpg")]);
  await button(page, "Compress 2 images").click();
  await button(page, "Cancel").click();
  await expect(button(page, "Compress 2 images")).toBeVisible();
  await expect(rows(page)).toHaveCount(2);
});

test("the ZIP keeps Arabic names, and equal names do not collide", async ({
  page,
}) => {
  await open(page);
  const small = fixture("photo.webp");
  await input(page).setInputFiles([
    image("واجب الإحصاء.jpg"),
    image("واجب الإحصاء.jpg"),
    image("photo.jpg"),
    image("PHOTO.jpg"),
    image("photo.png", fixture("screenshot.png")),
    image(`${encodeURIComponent("محاضرة 3")}.jpg`),
    image("شعار الكلية.webp", small),
    image("شعار الكلية.webp", small),
  ]);
  await button(page, "Compress 8 images").click();
  await expect(title(page, "8 images are ready")).toBeVisible();
  await expect(rows(page).nth(6)).toContainText(
    "Already under the target size, so it was kept as it is.",
  );
  await expect(page.getByText("The ZIP also has the images")).toBeVisible();

  const files = unzip((await save(page, "Download 8 images as a ZIP")).data);
  expect(files.map(({ name }) => name)).toEqual([
    "واجب الإحصاء-compressed.jpg",
    "واجب الإحصاء-compressed (2).jpg",
    "photo-compressed.jpg",
    "PHOTO-compressed (2).jpg",
    "photo-compressed (3).jpg",
    "محاضرة 3-compressed.jpg",
    "شعار الكلية.webp",
    "شعار الكلية (2).webp",
  ]);
  expect(files[6].data.equals(small)).toBe(true);
  // Every name holds its own image: only the fifth one was a screenshot.
  const sizes = await sizesOf(
    page,
    files.map(({ data }) => data),
  );
  expect(sizes[4]).toEqual([800, 600]);
  expect(sizes[3][0]).toBeGreaterThan(1500);
});

test("files that are no images are skipped, and the page says why", async ({
  page,
}) => {
  await open(page);
  await input(page).setInputFiles([
    image("notes.pdf", Buffer.from("%PDF-1.7 not an image")),
    image("photo.jpg"),
  ]);
  await expect(rows(page).first()).toContainText(
    "This type of file is not supported.",
  );
  await expect(
    page.getByRole("status").filter({ hasText: "1 image cannot be" }),
  ).toHaveCount(1);
  await button(page, "Compress 1 image").click();
  await expect(title(page, "Images ready: 1 of 2")).toBeVisible();
  const { name } = await save(page, "Download image");
  expect(name).toBe("photo-compressed.jpg");

  await button(page, "Compress other images").click();
  await input(page).setInputFiles([
    image("a.pdf", Buffer.from("%PDF-1.7 not an image")),
    image("b.jpg", Buffer.alloc(0)),
  ]);
  await expect(page.getByText("Choose other images")).toBeVisible();
  await expect(button(page, /^Compress/)).toHaveCount(0);
});

test("a lost connection stops the batch once, and then it goes on", async ({
  page,
}) => {
  await page.route("**/assets/worker-*.js", (route) => route.abort());
  await open(page);
  const workers = watchWorkers(page);
  await input(page).setInputFiles([
    image("a.jpg"),
    image("b.jpg"),
    image("c.jpg"),
  ]);
  await button(page, "Compress 3 images").click();
  await expect(page.getByRole("alert")).toHaveText(
    "The tool did not finish loading",
  );
  expect(workers.total).toBeLessThanOrEqual(1);
  await expect(page.locator("[data-ad-slot]")).toHaveCount(0);

  await page.unroute("**/assets/worker-*.js");
  await button(page, "Compress the remaining 3").click();
  await expect(title(page, "3 images are ready")).toBeVisible();
});

test("a ZIP that cannot be made has a message and another way", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Response.prototype.blob = () => Promise.reject(new Error("no memory"));
  });
  await open(page);
  await input(page).setInputFiles([image("a.jpg"), image("b.jpg")]);
  await button(page, "Compress 2 images").click();
  await button(page, "Download 2 images as a ZIP").click();
  await expect(page.getByRole("alert")).toHaveText(
    "The ZIP file could not be made. You can download each image from the list.",
  );
  expect((await save(page, "Download b.jpg")).name).toBe("b-compressed.jpg");
});

test("several images work with the keyboard only", async ({ page }) => {
  await open(page);
  await input(page).setInputFiles([image("a.jpg"), image("b.jpg")]);
  await expect(title(page, "Images")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Compress 2 images")).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(title(page, "2 images are ready")).toBeFocused();
  const names = [
    "Download 2 images as a ZIP",
    "Compress other images",
    "Download a.jpg",
    "Download b.jpg",
  ];
  for (const name of names) {
    await page.keyboard.press("Tab");
    await expect(button(page, name)).toBeFocused();
  }
});
