import { expect, test, type Page } from "@playwright/test";

import { saveResult, start, tools } from "./image-tools";
import { button } from "./tool-helpers";
import { unzip } from "./unzip";

// One rule for every image tool: a finished result is never lost. Whatever the
// student tries next, one button leads back to it, and it can be saved again.

const workers = "**/assets/worker-*.js";

/** The images in a file. A ZIP has the time in it, so its bytes can differ. */
const imagesIn = (file: Buffer) =>
  file.toString("latin1", 0, 2) === "PK"
    ? unzip(file).map(({ data }) => data)
    : [file];

async function expectEarlier(page: Page, earlier: Buffer) {
  await button(page, /^Back to/).click();
  const now = imagesIn(await saveResult(page));
  const before = imagesIn(earlier);
  expect(now).toHaveLength(before.length);
  now.forEach((image, index) => expect(image.equals(before[index])).toBe(true));
}

for (const tool of tools) {
  test.describe(tool.name, () => {
    let earlier: Buffer;
    test.beforeEach(async ({ page }) => {
      await start(page, tool);
      await tool.first(page);
      earlier = await saveResult(page);
      await tool.again(page);
    });

    test("the question is open again", async ({ page }) => {
      await expectEarlier(page, earlier);
    });

    test("another goal succeeds", async ({ page }) => {
      await tool.another(page);
      await expect(button(page, /^Download/).first()).toBeVisible();
      const later = await saveResult(page);
      expect(later.equals(earlier)).toBe(false);
      await expectEarlier(page, earlier);
      // And the later one is not lost by going back.
      await expectEarlier(page, later);
    });

    test("another goal fails", async ({ page }) => {
      await page.route(workers, (route) => route.abort());
      await tool.another(page);
      await expect(page.getByRole("alert")).toHaveText(
        "The tool did not finish loading",
      );
      await expectEarlier(page, earlier);
    });

    test("another goal is cancelled", async ({ page }) => {
      await page.route(workers, (route) =>
        route.fulfill({ contentType: "text/javascript", body: "for (;;);" }),
      );
      await tool.another(page);
      await button(page, "Cancel").click();
      await expectEarlier(page, earlier);
    });

    test("the original is the result, twice", async ({ page }) => {
      await tool.keepsOriginal(page);
      await expect(button(page, /^Back to/)).toBeVisible();
      if (tool.name !== "crop") {
        // Leaving that page for one more try does not lose it either.
        const again = button(
          page,
          /^(Change the (target|new)|Choose another format)/,
        );
        if ((await again.count()) > 0) {
          await again.click();
          await tool.keepsOriginal(page);
        }
      }
      await expectEarlier(page, earlier);
    });
  });
}
