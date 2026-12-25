import { expect, test, type Page } from "@playwright/test";

import { checkEverySize, expectOnFirstScreen } from "./every-size";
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
