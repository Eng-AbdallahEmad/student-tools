import { readFileSync, writeFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";
import { PDFDocument, PDFHexString, PDFName } from "pdf-lib";

import { checkEverySize, expectOnFirstScreen } from "./every-size";
import { readPdf } from "./read-pdf";
import { button, input, openTool, save, title } from "./tool-helpers";

const slug = "pdf-merge-split";
const pdf = (name: string, fixture: string) => ({
  name,
  mimeType: "application/pdf",
  buffer: readFileSync(`e2e/fixtures/pdf/${fixture}.pdf`),
});
const lecture = pdf("lecture.pdf", "arabic");
const sheets = pdf("sheets.pdf", "mixed-sizes");
const book = pdf("book.pdf", "hundred");
const locked = pdf("locked.pdf", "password");

const rows = (page: Page) =>
  page.getByRole("list", { name: "PDF files" }).getByRole("listitem");
const refused = (page: Page) =>
  page.getByRole("list", { name: "Files that cannot be merged" });
const names = (page: Page) =>
  rows(page)
    .locator("bdi")
    .filter({ hasText: /^(lecture|sheets|book)$/ });
const texts = async (data: Buffer) =>
  (await readPdf(data)).map(({ text }) => text);

test("three files become one, in the order on the page", async ({ page }) => {
  const { sent } = await openTool(page, slug);
  await input(page).setInputFiles([lecture, book, sheets]);
  await expect(rows(page).nth(1)).toContainText("100 pages");
  await button(page, "Merge 3 files").click();
  await expect(title(page, "The file is ready")).toBeFocused();

  const table = page.getByRole("table");
  await expect(table.getByRole("row").nth(1)).toContainText("1–3");
  await expect(table.getByRole("row").nth(2)).toContainText("4–103");
  await expect(table.getByRole("row").nth(3)).toContainText("104–106");
  const { name, data } = await save(page, "Download file");
  expect(name).toBe("lecture-merged.pdf");
  expect(await texts(data)).toEqual([
    ...(await texts(lecture.buffer)),
    ...(await texts(book.buffer)),
    ...(await texts(sheets.buffer)),
  ]);
  expect(sent).toEqual([]);
});

test("Arabic names stay Arabic", async ({ page }) => {
  await openTool(page, slug, "ar");
  await input(page).setInputFiles([
    { ...lecture, name: "محاضرة_1.pdf" },
    sheets,
  ]);
  await button(page, "دمج ملفين").click();
  const { name } = await save(page, "تنزيل الملف");
  expect(name).toBe("محاضرة_1_مدمج.pdf");
});

test.describe("the order", () => {
  test.beforeEach(async ({ page }) => {
    await openTool(page, slug);
    await input(page).setInputFiles([lecture, sheets, book]);
    await expect(button(page, "Merge 3 files")).toBeVisible();
  });

  test("changes with the arrows, and the focus stays", async ({ page }) => {
    const down = button(page, "Move down: lecture.pdf");
    await down.focus();
    await page.keyboard.press("Enter");
    await expect(names(page)).toHaveText(["sheets", "lecture", "book"]);
    await expect(down).toBeFocused();
    await expect(page.getByText("lecture.pdf is now 2 of 3")).toBeAttached();
    await page.keyboard.press("Enter");
    await expect(names(page)).toHaveText(["sheets", "book", "lecture"]);
    // The last one cannot go down, so the way back has the focus.
    await expect(down).toBeDisabled();
    await expect(button(page, "Move up: lecture.pdf")).toBeFocused();
  });

  for (const pointer of ["mouse", "finger"] as const) {
    test(`changes by dragging with a ${pointer}`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      const grip = await rows(page)
        .first()
        .locator("[data-grip]")
        .boundingBox();
      const last = await rows(page).last().boundingBox();
      const x = grip!.x + 20;
      const from = grip!.y + 20;
      const to = last!.y + last!.height;
      const client = await page.context().newCDPSession(page);
      const act = async (type: "Start" | "Move" | "End", y: number) => {
        if (pointer === "finger") {
          await client.send("Input.dispatchTouchEvent", {
            type: `touch${type}`,
            touchPoints: type === "End" ? [] : [{ x, y }],
          });
        } else {
          await page.mouse.move(x, y);
          if (type === "Start") await page.mouse.down();
          if (type === "End") await page.mouse.up();
        }
        await page.waitForTimeout(40);
      };
      await act("Start", from);
      const bubble = rows(page).locator("span[aria-hidden]").first();
      await expect(bubble).toHaveClass(/bg-pencil/);
      for (let step = 1; step <= 10; step += 1) {
        await act("Move", from + ((to - from) * step) / 10);
      }
      await act("End", to);
      await expect(names(page)).toHaveText(["sheets", "book", "lecture"]);
      await expect(page.locator(".bg-pencil")).toHaveCount(0);

      await button(page, "Merge 3 files").click();
      const { data } = await save(page, "Download file");
      const pages = await texts(data);
      expect(pages.slice(-3)).toEqual(await texts(lecture.buffer));
    });
  }

  test("a removed file comes back to its place", async ({ page }) => {
    await button(page, "Remove from the list: sheets.pdf").click();
    await expect(names(page)).toHaveText(["lecture", "book"]);
    await expect(button(page, "Undo")).toBeFocused();
    await button(page, "Remove from the list: lecture.pdf").click();
    // One file is not enough to merge.
    await expect(button(page, /^Merge/)).toHaveCount(0);
    await button(page, "Undo").click();
    await button(page, "Undo").click();
    await expect(names(page)).toHaveText(["lecture", "sheets", "book"]);
    await expect(button(page, "Undo")).toHaveCount(0);
  });

  test("more files go to the end", async ({ page }) => {
    await button(page, "Remove from the list: sheets.pdf").click();
    await input(page).setInputFiles([sheets]);
    await expect(names(page)).toHaveText(["lecture", "book", "sheets"]);
    await expect(button(page, "Merge 3 files")).toBeVisible();
  });
});

test.describe("files that cannot be used", () => {
  for (const [file, message] of [
    [locked, "The file is protected with a password"],
    [pdf("cut.pdf", "damaged"), "The file could not be opened"],
    [
      { ...lecture, name: "homework.pdf", buffer: Buffer.from("PK docx") },
      "This is not a PDF file",
    ],
    [{ ...lecture, buffer: Buffer.alloc(0) }, "The file is empty"],
  ] as const) {
    test(`alone: ${message}`, async ({ page }) => {
      await openTool(page, slug);
      await input(page).setInputFiles([file]);
      await expect(page.getByRole("alert")).toHaveText(message);
      await expect(page.getByText("Advertisement")).toHaveCount(0);
      await expect(
        page.getByText("the original files have not changed"),
      ).toBeVisible();
      await input(page).setInputFiles([lecture, sheets]);
      await expect(button(page, "Merge 2 files")).toBeVisible();
      await expect(refused(page)).toHaveCount(0);
    });
  }

  test("beside others, they do not stop them", async ({ page }) => {
    await openTool(page, slug);
    await input(page).setInputFiles([lecture, locked, sheets]);
    await expect(button(page, "Merge 2 files")).toBeVisible();
    await expect(names(page)).toHaveText(["lecture", "sheets"]);
    await expect(refused(page)).toContainText("protected with a password");
    await button(page, "Hide locked.pdf").click();
    await expect(refused(page)).toHaveCount(0);
  });

  test("a large file is refused before it is read", async ({
    page,
  }, testInfo) => {
    const large = testInfo.outputPath("large.pdf");
    writeFileSync(large, Buffer.alloc(51_000_000));
    await openTool(page, slug);
    await input(page).setInputFiles(large);
    await expect(page.getByRole("alert")).toHaveText(
      "The file is larger than the allowed size",
    );
    await expect(
      page.getByText("The limit of this tool is 50 MB"),
    ).toBeVisible();
  });

  test("too many pages, or bytes, are refused together", async ({
    page,
  }, testInfo) => {
    await openTool(page, slug);
    await input(page).setInputFiles(Array.from({ length: 6 }, () => book));
    await expect(
      page.getByText("There are 600 pages, and the limit of this tool is 500."),
    ).toBeVisible();
    await expect(button(page, /^Merge/)).toHaveCount(0);
    await button(page, "Remove from the list: book.pdf").first().click();
    await expect(button(page, "Merge 5 files")).toBeVisible();

    const half = testInfo.outputPath("half.pdf");
    const padding = Buffer.alloc(26_000_000);
    writeFileSync(half, Buffer.concat([lecture.buffer, padding]));
    await openTool(page, slug);
    await input(page).setInputFiles([half, half]);
    await expect(
      page.getByText("and the limit of this tool is 50 MB."),
    ).toBeVisible();
    await expect(button(page, /^Merge/)).toHaveCount(0);
  });

  test("a tool that did not load can be tried again", async ({ page }) => {
    await page.route("**/assets/worker-*.js", (route) => route.abort());
    await openTool(page, slug);
    await input(page).setInputFiles([lecture]);
    await expect(page.getByRole("alert")).toHaveText(
      "The tool did not finish loading",
    );
    await page.unroute("**/assets/worker-*.js");
    await button(page, "Try again").click();
    await expect(rows(page)).toContainText("3 pages");
    await expect(page.getByText("needs at least two files")).toBeVisible();
  });
});

test("what the new file loses is said before and after merging", async ({
  page,
}) => {
  await openTool(page, slug);
  await input(page).setInputFiles([
    pdf("form.pdf", "form"),
    lecture,
    pdf("signed.pdf", "signed"),
    pdf("book.pdf", "bookmarks"),
  ]);
  const merge = button(page, "Merge 4 files");
  await expect(merge).toBeVisible();
  const signature = page.getByText("The digital signature is no longer valid.");
  await expect(signature).toContainText("File 3.");
  await expect(page.getByText("Form fields become fixed.")).toContainText(
    "File 1.",
  );
  await expect(page.getByText("Bookmarks, the list")).toContainText("File 4.");

  await button(page, "Move up: signed.pdf").click();
  await expect(signature).toContainText("File 2.");
  await merge.click();
  await expect(title(page, "The file is ready")).toBeVisible();
  await expect(page.getByText("What changed in the new file")).toBeVisible();
  await expect(signature).toBeVisible();

  await openTool(page, slug);
  await input(page).setInputFiles([lecture, sheets]);
  await expect(button(page, "Merge 2 files")).toBeVisible();
  await expect(page.getByText("What will change")).toHaveCount(0);
});

test.describe("a finished file is never lost", () => {
  const workers = "**/assets/worker-*.js";
  let first: Buffer;
  test.beforeEach(async ({ page }) => {
    await openTool(page, slug);
    await input(page).setInputFiles([lecture, sheets]);
    await button(page, "Merge 2 files").click();
    first = (await save(page, "Download file")).data;
    await button(page, "Change the order").click();
    await button(page, "Move up: sheets.pdf").click();
  });
  const expectFirst = async (page: Page) => {
    await button(page, "Back to the earlier result").click();
    expect((await save(page, "Download file")).data.equals(first)).toBe(true);
  };

  test("after another order", async ({ page }) => {
    await button(page, "Merge 2 files").click();
    const second = await save(page, "Download file");
    expect(second.name).toBe("sheets-merged.pdf");
    await expectFirst(page);
    await button(page, "Back to the earlier result").click();
    const again = await save(page, "Download file");
    expect(again.data.equals(second.data)).toBe(true);
  });

  test("after a problem", async ({ page }) => {
    await page.route(workers, (route) => route.abort());
    await button(page, "Merge 2 files").click();
    await expect(page.getByRole("alert")).toHaveText(
      "The tool did not finish loading",
    );
    await expect(button(page, "Try again")).toBeVisible();
    await expectFirst(page);
  });

  test("after cancel, and the new order is kept too", async ({ page }) => {
    await page.route(workers, (route) =>
      route.fulfill({ contentType: "text/javascript", body: "for (;;);" }),
    );
    await button(page, "Merge 2 files").click();
    await expect(title(page, "Creating the file")).toBeFocused();
    await button(page, "Cancel").click();
    await expect(names(page)).toHaveText(["sheets", "lecture"]);
    await expectFirst(page);
  });
});

for (const locale of ["ar", "en"] as const) {
  test(`${locale}: every state fits on every screen`, async ({ page }) => {
    await openTool(page, slug, locale);
    const main = page.getByRole("main").getByRole("button");
    await expectOnFirstScreen(page, page.locator("main label").first());
    await input(page).setInputFiles([
      { ...lecture, name: "محاضرة_1_مقدمة_في_الإحصاء.pdf" },
      { ...sheets, name: "Lecture 02 - Probability and Random Variables.pdf" },
      { ...lecture, name: "ملخص_المحاضرة_الثالثة_بعد_المراجعة_final_v3.pdf" },
    ]);
    const merge = main.filter({ hasText: /^(دمج 3 ملفات|Merge 3 files)$/ });
    await expectOnFirstScreen(page, merge);
    await checkEverySize(page);
    await merge.click();
    const download = main.filter({ hasText: /^(تنزيل الملف|Download file)$/ });
    await expectOnFirstScreen(page, download);
    await checkEverySize(page);
  });
}

test("a file removed while it was opened comes back usable, also later", async ({
  page,
}) => {
  await openTool(page, slug);
  // The third file is never opened: its worker does nothing.
  let opened = 0;
  await page.route("**/assets/worker-*.js", (route) => {
    opened += 1;
    return opened === 3
      ? route.fulfill({ contentType: "text/javascript", body: "for (;;);" })
      : route.continue();
  });
  await input(page).setInputFiles([lecture, sheets, book]);
  await expect.poll(() => opened).toBe(3);
  await expect(rows(page).nth(1)).toContainText("3 pages");
  await button(page, "Remove from the list: book.pdf").click();
  await button(page, "Merge 2 files").click();
  await expect(title(page, "The file is ready")).toBeVisible();
  await button(page, "Change the order").click();
  await button(page, "Undo").click();
  await expect(rows(page).nth(2)).toContainText("100 pages");
  await expect(button(page, "Merge 3 files")).toBeVisible();
});

test("a file that is gone when merging is named, and the others still merge", async ({
  page,
}, testInfo) => {
  const paths = [lecture, sheets, book].map(({ name, buffer }) => {
    const path = testInfo.outputPath(name);
    writeFileSync(path, buffer);
    return path;
  });
  await openTool(page, slug);
  await input(page).setInputFiles(paths);
  await expect(button(page, "Merge 3 files")).toBeVisible();
  // Another program writes to it, so the browser may not read it any more.
  await page.waitForTimeout(50);
  writeFileSync(paths[1], Buffer.concat([sheets.buffer, Buffer.from("\n")]));
  await button(page, "Merge 3 files").click();
  await expect(page.getByRole("alert")).toHaveText(
    "The file could not be read",
  );
  await expect(
    page.getByRole("main").getByText("sheets", { exact: true }),
  ).toBeVisible();
  await button(page, "Back to the files").click();
  await expect(refused(page)).toContainText("sheets");
  await button(page, "Merge 2 files").click();
  const { data } = await save(page, "Download file");
  expect(await texts(data)).toHaveLength(103);
});

test("Arabic answers that cannot be shown are a warning before merging", async ({
  page,
}) => {
  const doc = await PDFDocument.load(pdf("form.pdf", "form").buffer);
  const field = doc.getForm().getTextField("student").acroField;
  field.dict.set(PDFName.of("V"), PDFHexString.fromText("سارة"));
  for (const { dict } of field.getWidgets()) dict.delete(PDFName.of("AP"));
  const buffer = Buffer.from(await doc.save({ updateFieldAppearances: false }));
  await openTool(page, slug);
  await input(page).setInputFiles([lecture, { ...lecture, buffer }]);
  await expect(button(page, "Merge 2 files")).toBeVisible();
  await expect(page.getByText("may not be visible")).toContainText("File 2.");
});
