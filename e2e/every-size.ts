import { expect, type Page } from "@playwright/test";

/**
 * The page as it stands now, on narrow and wide screens and with large text:
 * nothing sticks out, and everything that can be touched is large enough.
 */
export async function checkEverySize(page: Page) {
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
    .locator("a:visible, button:visible, label:visible:not([for])")
    .evaluateAll((elements) =>
      elements
        .filter((element) => !element.classList.contains("sr-only"))
        .filter((element) => element.getBoundingClientRect().height < 43.5)
        .map((element) => element.textContent),
    );
  expect(small).toEqual([]);
}

/** Bottom of an element, on the first screen of a small phone. */
export async function expectOnFirstScreen(
  page: Page,
  element: ReturnType<Page["locator"]>,
) {
  await page.setViewportSize({ width: 360, height: 660 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    return document.fonts.ready;
  });
  const box = await element.boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(660);
}
