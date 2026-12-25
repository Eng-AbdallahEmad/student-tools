import { expect, test, type Page } from "@playwright/test";

import { checkEverySize, expectOnFirstScreen } from "./every-size";
import { pdfFixture, readPdf } from "./read-pdf";
import { button, input, openTool, save, title } from "./tool-helpers";

// The second step of "merge and split": single pages.

const slug = "pdf-merge-split";
const pdf = (name: string, fixture: string) => ({
  name,
  mimeType: "application/pdf",
  buffer: Buffer.from(pdfFixture(fixture)),
});
const lecture = pdf("lecture.pdf", "arabic");
const links = pdf("links.pdf", "bookmarks");
const book = pdf("book.pdf", "hundred");

const rows = (page: Page) =>
  page.getByRole("list", { name: "Pages" }).getByRole("listitem");
const field = (page: Page) =>
  page.getByRole("textbox", { name: "Only the pages you need" });
const texts = async (data: Buffer | Uint8Array) =>
  (await readPdf(data)).map(({ text }) => text);

async function choosePages(page: Page, ...files: (typeof lecture)[]) {
  await openTool(page, slug);
  await input(page).setInputFiles(files);
  await button(page, "Choose and arrange pages").click();
  await expect(title(page, "Order of the pages")).toBeFocused();
}

/** How many pages have a picture now, and how many of those are not empty. */
const pictures = (page: Page) =>
  page.locator("[data-thumbnail] canvas").evaluateAll((all) => ({
    all: all.length,
    drawn: (all as HTMLCanvasElement[]).filter((canvas) => {
      const context = canvas.getContext("2d")!;
      const { width, height } = canvas;
      return context
        .getImageData(0, 0, width, height)
        .data.some((value) => value < 200);
    }).length,
  }));

test("pages can be typed, in a new order", async ({ page }) => {
  await choosePages(page, lecture);
  await field(page).fill("٣، 1");
  await field(page).press("Enter");
  await expect(rows(page)).toHaveText([/Page 3/, /Page 1/]);
  await expect(field(page)).toHaveValue("");
  await expect(button(page, "Undo")).toBeFocused();

  await button(page, "Create a file with 2 pages").click();
  await expect(page.getByRole("table")).toContainText("1–2");
  const { name, data } = await save(page, "Download file");
  expect(name).toBe("lecture-pages.pdf");
  const original = await texts(lecture.buffer);
  expect(await texts(data)).toEqual([original[2], original[0]]);
});

test("a wrong range says what is wrong, and changes nothing", async ({
  page,
}) => {
  await choosePages(page, lecture);
  for (const [typed, message] of [
    ["", "Type the page numbers first"],
    ["1-x", "is not a page number or a range"],
    ["2, 9", "The numbers go from 1 to 3"],
  ]) {
    await field(page).fill(typed);
    await button(page, "Keep").click();
    await expect(page.getByRole("alert")).toContainText(message);
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveAttribute("aria-invalid", "true");
  }
  await expect(rows(page)).toHaveCount(3);
  await field(page).fill("2");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a page can be turned, moved and deleted", async ({ page }) => {
  await choosePages(page, links);
  await button(page, "Turn right: Page 1").click();
  await button(page, "Move down: Page 1").click();
  await button(page, "Remove from the list: Page 3").click();
  await expect(page.getByText("Removed: Page 3")).toBeVisible();
  await expect(rows(page)).toHaveText([/Page 2/, /Page 1/]);

  await button(page, "Create a file with 2 pages").click();
  const { data } = await save(page, "Download file");
  const pages = await readPdf(data);
  const original = await readPdf(links.buffer);
  expect(pages.map(({ text }) => text)).toEqual([
    original[1].text,
    original[0].text,
  ]);
  expect(pages.map(({ rotate }) => rotate)).toEqual([0, 90]);
  expect(pages[1].size).toEqual([...original[0].size].reverse());
});

test("undo brings every page back", async ({ page }) => {
  await choosePages(page, lecture);
  await button(page, "Turn right: Page 2").click();
  await field(page).fill("3, 2");
  await button(page, "Keep").click();
  await button(page, "Remove from the list: Page 3").click();
  await button(page, "Remove from the list: Page 2").click();
  await expect(page.getByText("The new file has no pages.")).toBeVisible();
  await expect(button(page, /^Create/)).toHaveCount(0);
  for (let count = 0; count < 3; count += 1) {
    await button(page, "Undo").click();
  }
  await expect(rows(page)).toHaveText([/Page 1/, /Page 2/, /Page 3/]);
  await button(page, "Create a file with 3 pages").click();
  const { data } = await save(page, "Download file");
  // The turn was not part of what was undone.
  expect((await readPdf(data)).map(({ rotate }) => rotate)).toEqual([0, 90, 0]);
});

test("pages of several files can be mixed", async ({ page }) => {
  await choosePages(page, lecture, links);
  await expect(rows(page).nth(3)).toContainText("links");
  await field(page).fill("4, 1, 5");
  await button(page, "Keep").click();
  await button(page, "Create a file with 3 pages").click();
  const table = page.getByRole("table");
  await expect(table.getByRole("row").nth(1)).toContainText("links1, 3");
  await expect(table.getByRole("row").nth(2)).toContainText("lecture2");
  const { name, data } = await save(page, "Download file");
  expect(name).toBe("links-merged.pdf");
  const [first, second] = [
    await texts(lecture.buffer),
    await texts(links.buffer),
  ];
  expect(await texts(data)).toEqual([second[0], first[0], second[1]]);
});

test("only pages near the screen are drawn", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 660 });
  await choosePages(page, book);
  await expect(rows(page)).toHaveCount(100);
  await expect
    .poll(async () => (await pictures(page)).drawn)
    .toBeGreaterThan(3);
  expect((await pictures(page)).all).toBeLessThan(15);

  const last = rows(page).last();
  await last.scrollIntoViewIfNeeded();
  await expect(last.locator("canvas")).toBeVisible();
  await expect(rows(page).first().locator("canvas")).toHaveCount(0);
  expect((await pictures(page)).all).toBeLessThan(20);
});

test("without the pictures, everything else still works", async ({ page }) => {
  await page.route("**/assets/pdf*", (route) =>
    /merge-split/.test(route.request().url())
      ? route.continue()
      : route.abort(),
  );
  await choosePages(page, lecture);
  await expect(page.locator("[data-thumbnail] svg")).toHaveCount(3);
  await field(page).fill("2");
  await button(page, "Keep").click();
  await button(page, "Create a file with 1 page").click();
  await expect(title(page, "The file is ready")).toBeVisible();
});

test("the files are opened by PDF.js only in this step", async ({ page }) => {
  const { asked, sent } = await openTool(page, slug);
  await input(page).setInputFiles([lecture]);
  await expect(button(page, "Choose and arrange pages")).toBeVisible();
  const library = () =>
    asked.filter((path) => /\/pdf(\.|-\w{8}\.js)/.test(path));
  expect(library()).toEqual([]);
  await button(page, "Choose and arrange pages").click();
  await expect.poll(async () => (await pictures(page)).drawn).toBe(3);
  expect(library().length).toBeGreaterThan(0);
  expect(sent).toEqual([]);
});

test("going back to the files keeps what was done to the pages", async ({
  page,
}) => {
  await choosePages(page, lecture, links);
  await button(page, "Remove from the list: Page 1 of links.pdf").click();
  await button(page, "Back to the files").click();
  await expect(
    page.getByText("Merging from here includes every page"),
  ).toBeVisible();
  await input(page).setInputFiles([book]);
  await expect(button(page, "Merge 3 files")).toBeVisible();
  await button(page, "Choose and arrange pages").click();
  await expect(button(page, "Create a file with 105 pages")).toBeVisible();
  await button(page, "Undo").click();
  await expect(button(page, "Create a file with 106 pages")).toBeVisible();
  await expect(rows(page).nth(3)).toContainText("Page 1");
});

test("a finished file is never lost", async ({ page }) => {
  await choosePages(page, lecture);
  await button(page, "Create a file with 3 pages").click();
  const first = (await save(page, "Download file")).data;
  await button(page, "Change the pages").click();
  await button(page, "Remove from the list: Page 1").click();
  await button(page, "Create a file with 2 pages").click();
  const second = (await save(page, "Download file")).data;
  expect(second.equals(first)).toBe(false);
  await button(page, "Back to the earlier result").click();
  expect((await save(page, "Download file")).data.equals(first)).toBe(true);
  await button(page, "Back to the earlier result").click();
  expect((await save(page, "Download file")).data.equals(second)).toBe(true);
});

for (const locale of ["ar", "en"] as const) {
  test(`${locale}: the step fits on every screen`, async ({ page }) => {
    await openTool(page, slug, locale);
    await input(page).setInputFiles([
      { ...lecture, name: "ملخص_المحاضرة_الثالثة_بعد_المراجعة_final_v3.pdf" },
      { ...links, name: "Lecture 02 - Probability and Random Variables.pdf" },
    ]);
    const main = page.getByRole("main").getByRole("button");
    await main.filter({ hasText: /^(اختيار الصفحات|Choose and)/ }).click();
    await main.filter({ hasText: /^(اختيار|Keep)$/ }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expectOnFirstScreen(
      page,
      main.filter({ hasText: /^(إنشاء ملف|Create a file)/ }),
    );
    await checkEverySize(page);
  });
}

test("many files do not stay open in the background", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 660 });
  const files = Array.from({ length: 12 }, (_, index) => ({
    ...lecture,
    name: `file ${index}.pdf`,
  }));
  await choosePages(page, ...files);
  let most = 0;
  for (let index = 0; index < 36; index += 3) {
    const row = rows(page).nth(index);
    await row.scrollIntoViewIfNeeded();
    await expect(row.locator("canvas")).toBeVisible();
    most = Math.max(most, page.workers().length);
  }
  // Each open file has two workers.
  expect(most).toBeLessThanOrEqual(6);
  // The first one opens again, and is not empty.
  await rows(page).first().scrollIntoViewIfNeeded();
  await expect(rows(page).first().locator("canvas")).toBeVisible();
  const { all, drawn } = await pictures(page);
  expect(drawn).toBe(all);
});
