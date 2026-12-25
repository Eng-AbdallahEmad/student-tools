import { expect, test, type Page } from "@playwright/test";

import { locales } from "../app/i18n/locales";
import { homePath, toolPath } from "../app/site/paths";
import { previewUrl } from "./servers";

/** Collects script errors, including React hydration mismatches. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

const slug = "image-compress";

for (const locale of locales) {
  for (const path of [homePath(locale), toolPath(locale, slug)]) {
    // Hosts may add a trailing slash or serve the file name directly, so every
    // form must hydrate and keep the page.
    for (const url of [path, `${path}/`, `${path}/index.html`]) {
      test(`${url} hydrates without errors`, async ({ page }) => {
        const errors = collectErrors(page);
        await page.goto(previewUrl + path);
        const title = await page.title();
        await page.goto(previewUrl + url, { waitUntil: "networkidle" });

        // React marks the DOM nodes it has taken over.
        await page.waitForFunction(() =>
          Object.keys(document.body).some((key) => key.startsWith("__react")),
        );
        expect(errors).toEqual([]);
        await expect(page).toHaveTitle(title);
        await expect(page.getByRole("banner")).toBeVisible();
      });
    }
  }
}

test("the language switch keeps the page and loads it again", async ({
  page,
}) => {
  await page.goto(previewUrl + toolPath("ar", slug));
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));

  await page.getByRole("link", { name: "English" }).click();
  await page.waitForURL(previewUrl + toolPath("en", slug));
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(await page.evaluate(() => "sameDocument" in window)).toBe(false);

  await page.getByRole("link", { name: "العربية" }).click();
  await page.waitForURL(previewUrl + toolPath("ar", slug));
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("the 404 page runs no script and shows no error", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/ar/nothing", { waitUntil: "networkidle" });

  expect(await page.locator("script").count()).toBe(0);
  // Chrome itself logs the 404 status of the document.
  expect(errors.filter((text) => !text.includes("status of 404"))).toEqual([]);
});
