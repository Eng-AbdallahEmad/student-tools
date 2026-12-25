import { expect, test, type Page } from "@playwright/test";

import { expectOnFirstScreen } from "./every-size";
import { fakeDecoder, heicWith, noRoom } from "./heic-variants";
import {
  button,
  fixture,
  image,
  input,
  look,
  openTool,
  row,
  save,
  title,
} from "./tool-helpers";
import { unzip } from "./unzip";

// Rules that hold in every image tool: one image never stops the others, the
// page never promises more than the file has, and a message is always true.

const heic = fixture("iphone.heic");
const mostPixels = 4096 * 4096;
const alert = (page: Page) => page.getByRole("alert");

/** One HEIC photo through each tool, with the smallest possible change. */
const tools = [
  {
    slug: "image-compress",
    run: async (page: Page) => {
      await button(page, "Compress image").click();
    },
  },
  {
    slug: "image-resize",
    run: async (page: Page) => {
      await page.getByRole("radio", { name: "50%" }).check();
      await button(page, "Resize image").click();
    },
  },
  {
    slug: "image-convert",
    run: async (page: Page) => {
      await button(page, "Convert image").click();
    },
  },
  {
    slug: "image-crop",
    run: async (page: Page) => {
      await expect(page.getByRole("application").locator("img")).toBeVisible();
      await button(page, "Turn right").click();
      await button(page, "Turn right").click();
      await button(page, "Crop image").click();
    },
  },
];

for (const { slug, start, more } of [
  { slug: "image-compress", start: /^Compress 3/, more: async () => {} },
  {
    slug: "image-resize",
    start: /^Resize 3/,
    more: (page: Page) => page.getByRole("radio", { name: "50%" }).check(),
  },
  {
    slug: "image-convert",
    start: /^Convert 3/,
    more: (page: Page) => page.getByRole("radio", { name: "WebP" }).check(),
  },
]) {
  test(`${slug}: a decoder that does not load stops only the HEIC photo`, async ({
    page,
  }) => {
    await page.route("**/libheif*", (route) => route.abort());
    await openTool(page, slug);
    await input(page).setInputFiles([
      image("a.heic", heic),
      image("b.jpg"),
      image("c.png", fixture("screenshot.png")),
    ]);
    await more(page);
    await button(page, start).click();
    await expect(title(page, "Images ready: 2 of 3")).toBeVisible();
    await expect(row(page, 0)).toContainText("did not finish loading");

    await page.unroute("**/libheif*");
    await button(page, /the remaining image$/).click();
    await expect(title(page, "3 images are ready")).toBeVisible();
    const { data } = await save(page, "Download 3 images as a ZIP");
    expect(unzip(data)).toHaveLength(3);
  });
}

for (const { slug, run } of tools) {
  test(`${slug}: a transparent HEIC photo gets a white background, and the page says so`, async ({
    page,
  }) => {
    const size = { width: 1512, height: 850 };
    await fakeDecoder(page, { ...size, clearRight: true });
    await openTool(page, slug);
    await input(page).setInputFiles(
      image("sticker.heic", heicWith({ alpha: true })),
    );
    await run(page);
    await expect(title(page, "The image is ready")).toBeVisible();
    await expect(
      page.getByText("The transparent background is now white"),
    ).toBeVisible();
    const { data } = await save(page, /^Download image/);
    // Crop turned it upside down, so there the clear half is the first one.
    const clear = slug === "image-crop" ? 0.1 : 0.9;
    const { pixels } = await look(page, data, [
      [clear, 0.5],
      [1 - clear, 0.5],
    ]);
    for (const value of pixels[0]) expect(value).toBeGreaterThanOrEqual(253);
    expect(Math.abs(pixels[1][1] - 90)).toBeLessThanOrEqual(4);
  });

  test(`${slug}: an ordinary HEIC photo says nothing about a background`, async ({
    page,
  }) => {
    await openTool(page, slug);
    await input(page).setInputFiles(image("photo.heic", heic));
    await run(page);
    await expect(title(page, "The image is ready")).toBeVisible();
    await expect(page.getByText("background is now white")).toHaveCount(0);
  });

  for (const outcome of ["gives nothing", "breaks"] as const) {
    test(`${slug}: a phone without memory is not told that the photo is damaged (decoder ${outcome})`, async ({
      page,
    }) => {
      await fakeDecoder(page, outcome);
      if (outcome === "gives nothing") await noRoom(page);
      await openTool(page, slug);
      await input(page).setInputFiles(image("photo.heic", heic));
      if (slug !== "image-crop") await run(page);
      await expect(alert(page)).toHaveText(
        /^The (compression|resizing|conversion|cropping) stopped$/,
      );
      await expect(button(page, "Try again")).toBeVisible();
    });
  }
}

test("a damaged HEIC photo is still called damaged when there is room", async ({
  page,
}) => {
  await fakeDecoder(page, "gives nothing");
  await openTool(page, "image-convert");
  await input(page).setInputFiles(image("photo.heic", heic));
  await button(page, "Convert image").click();
  await expect(alert(page)).toHaveText("The image could not be opened");
});

test.describe("a photo of 24 MP, more than every phone can save", () => {
  const size = { width: 5712, height: 4284 };
  const large = image("large.heic", heicWith({ size }));
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60_000);
    await fakeDecoder(page, size);
  });

  async function expectFewer(page: Page) {
    const { data } = await save(page, /^Download image/);
    const { width, height } = await look(page, data);
    expect(width * height).toBeLessThanOrEqual(mostPixels);
    expect(width * height).toBeGreaterThan(mostPixels * 0.99);
    const shown = `${width}×${height}`;
    await expect(page.locator("main").getByText(shown).first()).toBeVisible();
  }

  test("resize: the same dimensions are announced as too large", async ({
    page,
  }) => {
    await openTool(page, "image-resize");
    await input(page).setInputFiles(large);
    await page.getByRole("textbox", { name: "Width" }).fill("5712");
    await expect(
      page.getByText("The tool cannot save an image that large."),
    ).toBeVisible();
    await button(page, "Resize image").click();
    await expect(
      page.getByText("These are the largest dimensions that can be saved"),
    ).toBeVisible();
    await expectFewer(page);
  });

  test("crop: a result smaller than its frame says so", async ({ page }) => {
    await openTool(page, "image-crop");
    await input(page).setInputFiles(large);
    await expect(page.getByRole("application").locator("img")).toBeVisible();
    await button(page, "Turn right").click();
    await expect(page.locator("main p > bdi")).toHaveText("4284×5712");
    await button(page, "Crop image").click();
    await expect(
      page.getByText(/^It was saved as \d+×\d+ instead of 4284×5712/),
    ).toBeVisible();
    await expectOnFirstScreen(page, button(page, "Download image"));
    await expectFewer(page);
  });

  test("convert: a smaller result says so", async ({ page }) => {
    await openTool(page, "image-convert");
    await input(page).setInputFiles(large);
    await button(page, "Convert image").click();
    await expect(
      page.getByText(/^It was saved as \d+×\d+ instead of 5712×4284/),
    ).toBeVisible();
    await expectFewer(page);
  });

  test("compress: a smaller result says so", async ({ page }) => {
    await openTool(page, "image-compress");
    await input(page).setInputFiles(large);
    await button(page, "Compress image").click();
    await expect(page.getByText("instead of 5712×4284")).toBeVisible();
  });
});

test.describe("the dimensions before the work are those of the decoder", () => {
  for (const [name, file, shown] of [
    ["as it lies", heicWith({}), "1512×850"],
    ["turned", heicWith({ turn: 3 }), "850×1512"],
    [
      "turned, while its second image is not",
      heicWith({ turn: 1, otherTurn: 0 }),
      "850×1512",
    ],
    [
      "not turned, while its second image is",
      heicWith({ turn: 0, otherTurn: 1 }),
      "1512×850",
    ],
    ["with a clean aperture", heicWith({ cropped: true }), "756×425"],
    [
      "turned, with a clean aperture",
      heicWith({ cropped: true, turn: 1 }),
      null,
    ],
  ] as const) {
    test(name, async ({ page }) => {
      await openTool(page, "image-convert");
      await input(page).setInputFiles(image("photo.heic", file));
      await button(page, "Convert image").click();
      const { data } = await save(page, "Download image");
      const { width, height } = await look(page, data);
      if (shown) expect(`${width}×${height}`).toBe(shown);

      await openTool(page, "image-resize");
      await input(page).setInputFiles(image("photo.heic", file));
      await expect(
        page.getByText(`The dimensions are ${width}×${height}.`),
      ).toBeVisible();
    });
  }
});

test.describe("starting before the first bytes are read", () => {
  /** Holds back every read of a file, until the page calls release(). */
  test.beforeEach(({ page }) =>
    page.addInitScript(`{
      const read = Blob.prototype.arrayBuffer;
      const gate = new Promise((resolve) => { window.release = resolve; });
      Blob.prototype.arrayBuffer = async function () {
        await gate;
        return read.call(this);
      };
    }`),
  );
  const release = (page: Page) =>
    page.evaluate(() => (window as unknown as { release(): void }).release());
  const width = (page: Page) =>
    page.getByRole("textbox", { name: "Width", exact: true });
  const height = (page: Page) =>
    page.getByRole("textbox", { name: "Height", exact: true });

  test("resize still knows the image after the result", async ({ page }) => {
    await openTool(page, "image-resize");
    await input(page).setInputFiles(image("photo.heic", heic));
    await width(page).fill("756");
    await button(page, "Resize image").click();
    await release(page);
    await expect(title(page, "The image is ready")).toBeVisible();
    await button(page, "Change the new dimensions").click();
    await expect(page.getByText("The dimensions are 1512×850.")).toBeVisible();
    await expect(height(page)).toHaveValue("425");
    await expect(page.getByText("HEIC photos are saved as JPG.")).toBeVisible();
  });

  test("resize still learns it after cancel", async ({ page }) => {
    await openTool(page, "image-resize");
    await input(page).setInputFiles(image("photo.jpg"));
    await width(page).fill("1000");
    await button(page, "Resize image").click();
    await button(page, "Cancel").click();
    await release(page);
    await expect(page.getByText("The dimensions are 2000×1500.")).toBeVisible();
    await expect(height(page)).toHaveValue("750");
  });

  test("compress still learns that a photo is HEIC after cancel", async ({
    page,
  }) => {
    await openTool(page, "image-compress");
    await page.getByRole("radio", { name: "Under 200 KB" }).check();
    await input(page).setInputFiles(image("photo.heic", heic));
    await button(page, "Compress image").click();
    await button(page, "Cancel").click();
    await release(page);
    await expect(page.getByText("HEIC photos are saved as JPG.")).toBeVisible();
  });
});
