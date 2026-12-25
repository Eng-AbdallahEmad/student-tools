import { expect, test } from "@playwright/test";

import { locales } from "../app/i18n/locales";
import { homePath, toolPath } from "../app/site/paths";
import {
  previewPath,
  previewStates,
} from "../app/tools/image-compress/preview/states";
import { previewUrl } from "./servers";

const paths = locales.flatMap((locale) => [
  homePath(locale),
  toolPath(locale, "image-compress"),
  ...previewStates.map((state) => previewPath(locale, state)),
]);

for (const path of paths) {
  test(`${path} works in every size, without errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto(previewUrl + path, { waitUntil: "networkidle" });
    for (const [width, textSize] of [
      [320, 100],
      [360, 100],
      [360, 200],
      [1280, 100],
    ]) {
      await page.setViewportSize({ width, height: 660 });
      const overflow = await page.evaluate((size) => {
        document.documentElement.style.fontSize = `${size}%`;
        return document.documentElement.scrollWidth - window.innerWidth;
      }, textSize);
      expect(overflow, `${width}px, text ${textSize}%`).toBeLessThanOrEqual(0);
    }

    await page.setViewportSize({ width: 360, height: 660 });
    await page.evaluate(() => (document.documentElement.style.fontSize = ""));
    const small = await page
      .locator("a:visible, button:visible, label:visible")
      .evaluateAll((elements) =>
        elements
          .filter((element) => !element.classList.contains("sr-only"))
          .filter((element) => element.getBoundingClientRect().height < 43.5)
          .map((element) => element.textContent),
      );
    expect(small).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for (const locale of locales) {
  for (const state of [
    "several-chosen",
    "several-refused",
    "several-working",
    "several-done",
    "several-mixed",
    "several-cancelled",
  ] as const) {
    test(`${locale} ${state} has its button on the first screen`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 660 });
      await page.goto(previewUrl + previewPath(locale, state));
      await page.evaluate(() => document.fonts.ready);
      const box = await page
        .locator("main button:has(span)")
        .first()
        .boundingBox();
      expect(box!.y + box!.height).toBeLessThanOrEqual(660);
    });
  }
}

test("names that differ only in the middle are shown in full", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 660 });
  await page.goto(previewUrl + previewPath("ar", "several-worst-case"));
  const list = page.getByRole("list", { name: "الصور" }).first();
  for (const part of ["قياس_الجهد", "قياس_التيار"]) {
    await expect(
      list.getByRole("listitem").filter({ hasText: part }).first(),
    ).toBeVisible();
    await expect(
      list.locator("bdi:not(.sr-only):visible", { hasText: part }),
    ).toHaveCount(1);
  }
});

test("the size choice works with the keyboard", async ({ page }) => {
  await page.goto(previewUrl + toolPath("ar", "image-compress"));
  const choices = page.getByRole("radio");
  await expect(choices.nth(1)).toBeChecked();

  await choices.nth(1).focus();
  await page.keyboard.press("ArrowDown");
  await expect(choices.nth(2)).toBeChecked();
});

test("problems are announced, and progress has a value", async ({ page }) => {
  await page.goto(previewUrl + previewPath("ar", "error"));
  await expect(page.getByRole("alert")).toHaveText(
    "الملف أكبر من الحجم المسموح",
  );

  await page.goto(previewUrl + previewPath("ar", "working"));
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "62",
  );
});

test("adverts never appear while working or after an error", async ({
  page,
}) => {
  const adverts = page.locator("[data-ad-slot]");
  for (const state of ["working", "error"] as const) {
    await page.goto(previewUrl + previewPath("ar", state));
    await expect(adverts).toHaveCount(0);
  }
  await page.goto(previewUrl + previewPath("ar", "done"));
  await expect(adverts).toHaveCount(2);
});

test("a long file name is shortened for the eye, not for screen readers", async ({
  page,
}) => {
  await page.goto(previewUrl + previewPath("ar", "target-missed"));
  const name = "مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_الدكتور_final_v7";

  await page.setViewportSize({ width: 360, height: 660 });
  await expect(page.locator("bdi[aria-hidden]:visible")).toContainText("…");
  await expect(page.locator("bdi.sr-only", { hasText: name })).toHaveCount(1);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("bdi[aria-hidden]:visible")).toHaveText(name);
});

test("the choice and the main button are visible in high-contrast mode", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(previewUrl + toolPath("ar", "image-compress"));
  // High contrast removes our fills, so the browser must draw the radio itself.
  await expect(page.getByRole("radio").first()).toHaveCSS("appearance", "auto");
  await expect(page.locator("main label:has([type=file])")).toHaveCSS(
    "border-top-width",
    "2px",
  );
});

test("the drop area answers a drag, and a near miss keeps the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(previewUrl + toolPath("ar", "image-compress"), {
    waitUntil: "networkidle",
  });
  const area = page.locator("div", { hasText: /^إفلات الصور هنا/ }).last();

  await area.dispatchEvent("dragenter");
  await expect(area).toHaveAttribute("data-over", "true");
  await area.dispatchEvent("dragleave");
  await expect(area).not.toHaveAttribute("data-over");

  const opened = await page.evaluate(() =>
    document.body.dispatchEvent(
      new DragEvent("drop", { bubbles: true, cancelable: true }),
    ),
  );
  expect(opened).toBe(false);
});

for (const locale of locales) {
  test(`${locale} size labels never touch at 200% text`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(previewUrl + toolPath(locale, "image-compress"));
    const touching = await page.evaluate(async () => {
      document.documentElement.style.fontSize = "200%";
      await document.fonts.ready;
      const boxes = [
        ...document.querySelectorAll("label:has([type=radio]) span"),
      ].map((label) => {
        const range = document.createRange();
        range.selectNodeContents(label);
        return range.getBoundingClientRect();
      });
      return boxes.some((a, index) =>
        boxes
          .slice(index + 1)
          .some(
            (b) =>
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > -6 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0,
          ),
      );
    });
    expect(touching).toBe(false);
  });
}

test("a date in an Arabic file name reads in its own order", async ({
  page,
}) => {
  await page.goto(previewUrl + previewPath("ar", "worst-case"));
  await expect(
    page.locator('bdi[dir="ltr"]', { hasText: "14-12-2026" }),
  ).toBeVisible();
});
