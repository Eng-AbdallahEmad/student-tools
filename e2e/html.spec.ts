import { expect, test } from "@playwright/test";

import { localeInfo, locales } from "../app/i18n/locales";
import { getMessages } from "../app/i18n/messages";
import { homePath, toolPath } from "../app/site/paths";
import { tools } from "../app/tools/registry";
import { previewUrl } from "./servers";

// Everything here must work from the HTML alone.
test.use({ javaScriptEnabled: false });

for (const locale of locales) {
  const t = getMessages(locale);
  const { dir } = localeInfo[locale];

  test(`${locale} home has its text, lang and dir`, async ({ page }) => {
    await page.goto(homePath(locale));

    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await expect(page).toHaveTitle(`${t.home.metaTitle} | ${t.siteName}`);
    await expect(page.locator("h1")).toHaveText(t.home.title);
    await expect(page.getByText(t.home.intro)).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText(t.footerPrivacy);
    for (const tool of tools) {
      const { problem, description, name } = tool.text[locale];
      const entry = page.getByRole("listitem").filter({ hasText: name });
      await expect(entry).toContainText(problem ?? description);
    }
  });

  for (const tool of tools) {
    test(`${locale} ${tool.slug} has its text, lang and dir`, async ({
      page,
    }) => {
      const text = tool.text[locale];
      const url =
        tool.status === "live"
          ? toolPath(locale, tool.slug)
          : previewUrl + toolPath(locale, tool.slug);
      const response = await page.goto(url);

      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page).toHaveTitle(`${text.name} | ${t.siteName}`);
      await expect(page.locator("h1")).toHaveText(text.name);
      for (const { question, answer } of text.faq) {
        await expect(page.getByText(question)).toBeVisible();
        await expect(page.getByText(answer)).toBeVisible();
      }
    });
  }
}

test("the raw Arabic HTML contains Arabic text", async ({ request }) => {
  const html = await (await request.get("/ar")).text();

  expect(html).toContain('<html lang="ar" dir="rtl">');
  expect(html).toContain("ما المشكلة في الملف؟");
});

test("/ sends people to Arabic without JavaScript", async ({
  page,
  request,
}) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain('href="/ar"');
  expect(html).toContain('href="/en"');

  await page.goto("/");
  await page.waitForURL("**/ar");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
});

for (const path of ["/nothing", "/ar/nothing", "/en/tools/nothing"]) {
  test(`${path} is a real 404 in both languages`, async ({ page }) => {
    const response = await page.goto(path);

    expect(response?.status()).toBe(404);
    for (const locale of locales) {
      const section = page.locator(`section[lang="${locale}"]`);
      const { title, homeLink } = getMessages(locale).notFound;
      await expect(section).toHaveAttribute("dir", localeInfo[locale].dir);
      await expect(section.getByRole("heading")).toHaveText(title);
      await expect(
        section.getByRole("link", { name: homeLink }),
      ).toHaveAttribute("href", homePath(locale));
    }
  });
}
