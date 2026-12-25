import { expect, test, type Page } from "@playwright/test";

import { checkEverySize, expectOnFirstScreen } from "./every-size";
import { heicWith } from "./heic-variants";
import { readPdf } from "./read-pdf";
import {
  button,
  fixture,
  image,
  input,
  openTool,
  save,
  title,
} from "./tool-helpers";

const slug = "images-to-pdf";
const photo = image("photo.jpg"); // 2000×1500
const heic = image("sea.heic", fixture("iphone.heic")); // 1512×850
const logo = image("logo.png", fixture("logo.png")); // Square, transparent.

const rows = (page: Page) =>
  page.getByRole("list", { name: "Images" }).getByRole("listitem");
const names = (page: Page) =>
  rows(page)
    .locator("bdi.sr-only, bdi:not([aria-hidden])")
    .filter({
      hasText: /^(photo|sea|logo|page \d+)$/,
    });
const refused = (page: Page) =>
  page.getByRole("list", { name: "Images that cannot be used" });
const make = (page: Page, count: string) =>
  button(page, `Create a PDF from ${count}`);
const choose = (page: Page, name: string) =>
  page.getByRole("radio", { name, exact: true }).check();

async function download(page: Page) {
  const { name, data } = await save(page, "Download PDF");
  const pages = await readPdf(data);
  return { name, data, sizes: pages.map(({ size }) => size) };
}
/** Width by height: more than 1 is a wide page. */
const shapes = (sizes: number[][]) =>
  sizes.map(([width, height]) => Number((width / height).toFixed(2)));

test("images of every type become one PDF, on A4 pages", async ({ page }) => {
  const { sent } = await openTool(page, slug);
  await input(page).setInputFiles([
    photo,
    heic,
    logo,
    image("photo.webp", fixture("photo.webp")),
  ]);
  await make(page, "4 images").click();
  await expect(title(page, "The PDF is ready")).toBeFocused();
  // The size is on the page before the download.
  await expect(page.getByText(/^\d+(\.\d)?\s(KB|MB)$/)).toBeVisible();
  const { name, data, sizes } = await download(page);
  expect(name).toBe("photo.pdf");
  expect(sizes[0]).toEqual([842, 595]);
  expect(sizes).toHaveLength(4);
  for (const size of sizes) expect([...size].sort()).toEqual([595, 842]);
  // Nothing that a camera writes into a photo, such as the place.
  expect(data.includes("Exif")).toBe(false);
  expect(sent).toEqual([]);
});

test("the order, the turns and the page are as they look", async ({ page }) => {
  await openTool(page, slug);
  await choosePhotos(page);
  await button(page, "Move up: logo.png").click();
  await button(page, "Turn right: sea.heic").click();
  await expect(names(page)).toHaveText(["photo", "logo", "sea"]);
  await choose(page, "Same as image");
  await make(page, "3 images").click();
  const { sizes } = await download(page);
  expect(shapes(sizes)).toEqual([1.33, 1, 0.56]);
});

async function choosePhotos(page: Page) {
  await input(page).setInputFiles([photo, heic, logo]);
  await expect(make(page, "3 images")).toBeVisible();
}

test("a photo that was held upright gets an upright page", async ({ page }) => {
  await openTool(page, slug);
  await input(page).setInputFiles([
    image("upright.jpg", fixture("iphone.jpg")),
  ]);
  await expect(rows(page).locator("img")).toBeVisible();
  await make(page, "1 image").click();
  expect((await download(page)).sizes).toEqual([[595, 842]]);
});

test("the names can give the order, and undo takes it back", async ({
  page,
}) => {
  await openTool(page, slug);
  await input(page).setInputFiles(
    ["page 10.jpg", "page 2.jpg", "page 1.jpg"].map((name) => image(name)),
  );
  await button(page, "Order by name").click();
  await expect(names(page)).toHaveText(["page 1", "page 2", "page 10"]);
  await expect(button(page, "Undo")).toBeFocused();
  await button(page, "Remove from the list: page 2.jpg").click();
  await expect(names(page)).toHaveText(["page 1", "page 10"]);
  await button(page, "Undo").click();
  await button(page, "Undo").click();
  await expect(names(page)).toHaveText(["page 10", "page 2", "page 1"]);
});

test("the smaller file is smaller, and the clearer one is not lost", async ({
  page,
}) => {
  await openTool(page, slug);
  await input(page).setInputFiles([photo, { ...photo, name: "b.jpg" }]);
  await make(page, "2 images").click();
  const clear = await download(page);
  expect(clear.data.length).toBeLessThan(2_010_000);
  await button(page, "Create a smaller file").click();
  await expect(button(page, "Create a clearer file")).toBeVisible();
  const small = await download(page);
  // This photo is all noise, and clarity stops it a little above 250 KB.
  expect(small.data.length).toBeLessThan(560_000);
  expect(small.data.length).toBeLessThan(clear.data.length);

  await button(page, "Back to the earlier result").click();
  expect((await download(page)).data.equals(clear.data)).toBe(true);
  await button(page, "Back to the earlier result").click();
  expect((await download(page)).data.equals(small.data)).toBe(true);
});

test("another page needs no new work on the images", async ({ page }) => {
  await openTool(page, slug);
  await input(page).setInputFiles([photo]);
  await make(page, "1 image").click();
  await button(page, "Change the images or pages").click();
  // Compressing again would fail now.
  let asked = 0;
  await page.route("**/assets/worker-*.js", async (route) => {
    asked += 1;
    await route.continue();
  });
  await choose(page, "Same as image");
  await make(page, "1 image").click();
  expect(shapes((await download(page)).sizes)).toEqual([1.33]);
  expect(asked).toBe(1);
});

test.describe("images that cannot be used", () => {
  test("one alone says why", async ({ page }) => {
    await openTool(page, slug);
    await input(page).setInputFiles([image("notes.docx", Buffer.from("PK.."))]);
    await expect(page.getByRole("alert")).toHaveText(
      "This type of file is not supported",
    );
    await expect(page.getByText("Advertisement")).toHaveCount(0);
    await input(page).setInputFiles([photo]);
    await expect(make(page, "1 image")).toBeVisible();
    await expect(refused(page)).toHaveCount(0);
  });

  test("a damaged one is found before the work", async ({ page }) => {
    await openTool(page, slug);
    const cut = Buffer.from(fixture("photo.jpg"));
    cut.fill(0, 700); // The dimensions are there, and the picture is not.
    await input(page).setInputFiles([photo, image("cut.jpg", cut), logo]);
    await expect(refused(page)).toContainText("could not be opened");
    await expect(names(page)).toHaveText(["photo", "logo"]);
    await make(page, "2 images").click();
    expect((await download(page)).sizes).toHaveLength(2);
  });

  test("too many are refused together", async ({ page }) => {
    await openTool(page, slug);
    await input(page).setInputFiles(
      Array.from({ length: 101 }, (_, index) =>
        image(`page ${index}.png`, fixture("logo.png").subarray(0, 3000)),
      ),
    );
    await expect(
      page.getByText(
        "There are 101 images, and the limit of this tool is 100.",
      ),
    ).toBeVisible();
    await expect(button(page, /^Create a PDF/)).toHaveCount(0);
  });

  test("a decoder that does not load names the photo", async ({ page }) => {
    await page.route("**/libheif*", (route) => route.abort());
    await openTool(page, slug);
    await input(page).setInputFiles([photo, heic]);
    await make(page, "2 images").click();
    await expect(page.getByRole("alert")).toHaveText(
      "The tool did not finish loading",
    );
    await expect(page.getByRole("main").getByText("sea")).toBeVisible();
    await page.unroute("**/libheif*");
    await button(page, "Try again").click();
    expect((await download(page)).sizes).toHaveLength(2);
  });
});

test("cancel keeps the images, their order and the earlier file", async ({
  page,
}) => {
  await openTool(page, slug);
  await choosePhotos(page);
  await make(page, "3 images").click();
  const first = await download(page);
  await button(page, "Change the images or pages").click();
  await button(page, "Move up: logo.png").click();
  await choose(page, "Smaller file");
  await page.route("**/assets/worker-*.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "for (;;);" }),
  );
  await make(page, "3 images").click();
  await expect(title(page, "Creating the PDF")).toBeFocused();
  await expect(page.getByText("Image 1 of 3")).toBeVisible();
  await button(page, "Cancel").click();
  await expect(names(page)).toHaveText(["photo", "logo", "sea"]);
  await button(page, "Back to the earlier result").click();
  expect((await download(page)).data.equals(first.data)).toBe(true);
});

for (const locale of ["ar", "en"] as const) {
  test(`${locale}: every state fits on every screen`, async ({ page }) => {
    test.setTimeout(60_000);
    await openTool(page, slug, locale);
    const main = page.getByRole("main").getByRole("button");
    await expectOnFirstScreen(page, page.locator("main label").first());
    await checkEverySize(page);
    await input(page).setInputFiles([
      {
        ...photo,
        name: "واجب_الإحصاء_صفحة_1_بعد_تعديلات_الدكتور_final_v7.jpg",
      },
      { ...logo, name: "Screenshot_20261214-093512_WhatsApp.png" },
      image("ملف.docx", Buffer.from("PK..")),
    ]);
    const start = main.filter({ hasText: /^(إنشاء PDF|Create a PDF)/ });
    await expectOnFirstScreen(page, start);
    await checkEverySize(page);
    await start.click();
    const result = main.filter({ hasText: /^(تنزيل ملف PDF|Download PDF)$/ });
    await expect(result).toBeVisible();
    await expectOnFirstScreen(page, result);
    await checkEverySize(page);
  });
}

test("undo of a new order keeps the images that were added since", async ({
  page,
}) => {
  await openTool(page, slug);
  await input(page).setInputFiles([image("page 2.jpg"), image("page 1.jpg")]);
  await button(page, "Order by name").click();
  await expect(names(page)).toHaveText(["page 1", "page 2"]);
  await input(page).setInputFiles([image("page 3.jpg"), image("page 4.jpg")]);
  await expect(names(page)).toHaveCount(4);
  await button(page, "Undo").click();
  await expect(names(page)).toHaveText([
    "page 2",
    "page 1",
    "page 3",
    "page 4",
  ]);
  await expect(make(page, "4 images")).toBeVisible();
});

test.describe("images whose first bytes come late", () => {
  /** Holds back every read of a file whose name starts with "slow". */
  test.beforeEach(({ page }) =>
    page.addInitScript(`{
      const slow = new WeakSet();
      const slice = Blob.prototype.slice;
      const read = Blob.prototype.arrayBuffer;
      const gate = new Promise((resolve) => { window.release = resolve; });
      Blob.prototype.slice = function (...args) {
        const part = slice.apply(this, args);
        if (this.name?.startsWith("slow") || slow.has(this)) slow.add(part);
        return part;
      };
      Blob.prototype.arrayBuffer = async function () {
        if (this.name?.startsWith("slow") || slow.has(this)) await gate;
        return read.call(this);
      };
    }`),
  );
  const release = (page: Page) =>
    page.evaluate(() => (window as unknown as { release(): void }).release());

  test("an early start does not skip the limits, and gives the real reason", async ({
    page,
  }) => {
    await openTool(page, slug);
    const size = { width: 8000, height: 6000 };
    await input(page).setInputFiles([
      photo,
      image("slow notes.jpg", Buffer.from("not an image, but a long text")),
      image("slow large.heic", heicWith({ size })),
    ]);
    await page
      .getByRole("main")
      .getByRole("button", { name: /^(Create a PDF|Opening the images)/ })
      .click({ force: true });
    await release(page);
    await expect(refused(page)).toContainText("type of file is not supported");
    await expect(refused(page)).toContainText("dimensions are larger");
    await make(page, "1 image").click();
    expect((await download(page)).sizes).toHaveLength(1);
  });

  test("an image removed meanwhile comes back with its picture", async ({
    page,
  }) => {
    await openTool(page, slug);
    await input(page).setInputFiles([photo, image("slow.jpg")]);
    await button(page, "Remove from the list: slow.jpg").click();
    await make(page, "1 image").click();
    await expect(title(page, "The PDF is ready")).toBeVisible();
    await release(page);
    await button(page, "Change the images or pages").click();
    await button(page, "Undo").click();
    await expect(rows(page).nth(1).locator("img")).toBeVisible();
    await make(page, "2 images").click();
    expect((await download(page)).sizes).toHaveLength(2);
  });
});

/** Small JPG files, as chat apps make them. */
const chatPhoto = (page: Page, look: "drawing" | "noise") =>
  page.evaluate(async (kind) => {
    const canvas = new OffscreenCanvas(1500, 1200);
    const context = canvas.getContext("2d")!;
    const pixels = context.createImageData(1500, 1200);
    let seed = 7;
    for (let at = 0; at < pixels.data.length; at += 4) {
      seed = (seed * 16807) % 2147483647;
      const wave = 128 + 90 * Math.sin(at / 900) + (seed % 12);
      const value = kind === "noise" ? seed % 256 : wave;
      pixels.data.fill(value, at, at + 3);
      pixels.data[at + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: kind === "noise" ? 0.05 : 0.75,
    });
    return [...new Uint8Array(await blob.arrayBuffer())];
  }, look);

test("a smaller file is really smaller, also for photos from a chat", async ({
  page,
}) => {
  await openTool(page, slug);
  const chat = Buffer.from(await chatPhoto(page, "drawing"));
  expect(chat.length).toBeLessThan(250_000);
  await input(page).setInputFiles([image("a.jpg", chat), image("b.jpg", chat)]);
  await make(page, "2 images").click();
  const clear = await download(page);
  await button(page, "Create a smaller file").click();
  await expect(button(page, "Create a clearer file")).toBeVisible();
  const small = await download(page);
  // How much depends on the photo, because the writing has to stay readable.
  expect(small.data.length).toBeLessThan(clear.data.length * 0.95);
});

test("when it cannot get smaller, the page says so", async ({ page }) => {
  await openTool(page, slug);
  const noise = Buffer.from(await chatPhoto(page, "noise"));
  await input(page).setInputFiles([image("a.jpg", noise)]);
  await make(page, "1 image").click();
  const clear = await download(page);
  await button(page, "Create a smaller file").click();
  await expect(page.getByText("The file did not get smaller.")).toBeVisible();
  await button(page, "Back to the earlier result").click();
  expect((await download(page)).data.equals(clear.data)).toBe(true);
});

test("a background that becomes white is mentioned", async ({ page }) => {
  await openTool(page, slug);
  const note = page.getByText("The transparent background is now white");
  await input(page).setInputFiles([photo, logo]);
  await make(page, "2 images").click();
  await expect(title(page, "The PDF is ready")).toBeVisible();
  await expect(note).toBeVisible();
  // Also when the image was already made for the file before.
  await button(page, "Change the images or pages").click();
  await make(page, "2 images").click();
  await expect(note).toBeVisible();
  await button(page, "Change the images or pages").click();
  await button(page, "Remove from the list: logo.png").click();
  await make(page, "1 image").click();
  await expect(title(page, "The PDF is ready")).toBeVisible();
  await expect(note).toHaveCount(0);
});
