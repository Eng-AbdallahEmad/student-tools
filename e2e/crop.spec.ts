import { expect, test, type CDPSession, type Page } from "@playwright/test";

import { checkEverySize, expectOnFirstScreen } from "./every-size";
import { blue, green, quartersPng, red, transparentPng, yellow } from "./png";
import {
  button,
  fixture,
  image,
  input,
  look,
  openTool,
  save,
  title,
} from "./tool-helpers";

const quarters = quartersPng(1200, 800);
const stage = (page: Page) => page.getByRole("application");
const corner = (page: Page, name: string) =>
  stage(page).getByRole("button", { name });
const size = (page: Page, text: string) =>
  page.locator("main p > bdi", { hasText: text });

async function edit(page: Page, name = "photo.png", buffer = quarters) {
  const log = await openTool(page, "image-crop");
  await input(page).setInputFiles(image(name, buffer));
  await expect(corner(page, "Frame")).toBeVisible();
  return log;
}

async function centre(page: Page, name: string) {
  const box = (await corner(page, name).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Real fingers, as the browser gets them from a touch screen. */
function fingers(client: CDPSession) {
  const send = (
    type: "touchStart" | "touchMove" | "touchEnd",
    ...points: { x: number; y: number }[]
  ) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map((point, id) => ({ ...point, id })),
    });
  return {
    send,
    async drag(
      from: { x: number; y: number },
      by: { x: number; y: number },
      wait = 0,
    ) {
      await send("touchStart", from);
      for (let step = 1; step <= 10; step += 1) {
        await send("touchMove", {
          x: from.x + (by.x * step) / 10,
          y: from.y + (by.y * step) / 10,
        });
      }
      if (wait) await new Promise((done) => setTimeout(done, wait));
      await send("touchEnd");
    },
  };
}

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 360, height: 660 },
    hasTouch: true,
    isMobile: true,
  });

  test("one thumb moves a corner, and the page stays still", async ({
    page,
  }) => {
    const { sent } = await edit(page);
    const touch = fingers(await page.context().newCDPSession(page));
    const scroll = () => page.evaluate(() => window.scrollY);
    const before = await scroll();

    // Straight up and down is how a page scrolls, and here it must not.
    await touch.drag(await centre(page, "Bottom right corner"), {
      x: -100,
      y: -80,
    });
    const text = (await size(page, "×").first().innerText()).split("×");
    const [width, height] = text.map(Number);
    expect(width).toBeLessThan(900);
    expect(height).toBeLessThan(600);
    await touch.drag(await centre(page, "Frame"), { x: 0, y: 60 });
    await touch.drag(await centre(page, "Frame"), { x: 0, y: -160 });
    expect(await scroll()).toBe(before);
    await expect(size(page, `${width}×${height}`)).toBeVisible();

    await button(page, "Crop image").click();
    await expect(title(page, "The image is ready")).toBeFocused();
    const { name, data } = await save(page, "Download image");
    expect(name).toBe("photo-cropped.png");
    const result = await look(page, data, [[0.02, 0.02]]);
    expect(result).toMatchObject({ width, height, pixels: [red] });
    expect(sent).toEqual([]);
  });

  test("two fingers zoom the image, not the page and not the frame", async ({
    page,
  }) => {
    await edit(page);
    const touch = fingers(await page.context().newCDPSession(page));
    const picture = stage(page).locator("img");
    const before = (await picture.boundingBox())!;
    const box = (await stage(page).boundingBox())!;
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

    await touch.send("touchStart", { ...at, x: at.x - 20 });
    await touch.send(
      "touchStart",
      { ...at, x: at.x - 20 },
      { ...at, x: at.x + 20 },
    );
    for (const apart of [30, 40, 50, 60]) {
      await touch.send(
        "touchMove",
        { ...at, x: at.x - apart },
        { ...at, x: at.x + apart },
      );
    }
    await touch.send("touchEnd");
    const after = (await picture.boundingBox())!;
    expect(after.width / before.width).toBeCloseTo(3, 1);
    await expect(size(page, "1200×800")).toBeVisible();
    expect(await page.evaluate(() => window.visualViewport!.scale)).toBe(1);
  });

  test("one thumb frames a part that is longer than the view", async ({
    page,
  }) => {
    await edit(page, "chat.png", quartersPng(300, 3000));
    // It starts close enough to read, with the first part framed.
    const [, first] = (await size(page, "×").first().innerText()).split("×");
    expect(Number(first)).toBeLessThan(1500);
    const touch = fingers(await page.context().newCDPSession(page));
    const box = (await stage(page).boundingBox())!;
    const from = await centre(page, "Bottom right corner");
    // Held at the lower edge, the image moves on under the thumb.
    await touch.drag(from, { x: 0, y: box.y + box.height - 5 - from.y }, 2500);
    await expect
      .poll(async () =>
        Number((await size(page, "×").first().innerText()).split("×")[1]),
      )
      .toBeGreaterThan(2500);
  });

  test("every handle is a full target, also around a tiny frame", async ({
    page,
  }) => {
    await edit(page);
    const touch = fingers(await page.context().newCDPSession(page));
    await touch.drag(await centre(page, "Bottom right corner"), {
      x: -330,
      y: -330,
    });
    const boxes = await stage(page)
      .locator("[data-grip]:not([data-grip=frame])")
      .evaluateAll((handles) =>
        handles.map((handle) => {
          const { x, y, width, height } = handle.getBoundingClientRect();
          return { x, y, width, height };
        }),
      );
    expect(boxes).toHaveLength(4);
    for (const [index, a] of boxes.entries()) {
      expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(44);
      for (const b of boxes.slice(index + 1)) {
        const apart = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
        expect(apart).toBeGreaterThanOrEqual(44);
      }
    }
  });

  test("the whole editor fits on one screen", async ({ page }) => {
    await edit(page);
    await page.getByRole("radio", { name: "4×6" }).check();
    for (const element of [stage(page), button(page, "Crop image")]) {
      await expect(element).toBeInViewport({ ratio: 1 });
    }
  });
});

test("the keyboard alone can crop", async ({ page }) => {
  await openTool(page, "image-crop");
  await input(page).setInputFiles(image("photo.png", quarters));
  await expect(title(page, "The part you need")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(corner(page, "Frame")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(corner(page, "Top left corner")).toBeFocused();
  // One percent of the long side is 12 pixels, and one pixel with Shift.
  for (let step = 0; step < 50; step += 1) {
    await page.keyboard.press("ArrowRight");
  }
  await expect(size(page, "600×800")).toBeVisible();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(size(page, "599×799")).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "599×799" }),
  ).toHaveCount(1);

  await corner(page, "Frame").focus();
  for (let step = 0; step < 60; step += 1) {
    await page.keyboard.press("ArrowLeft");
  }
  await button(page, "Crop image").focus();
  await page.keyboard.press("Enter");
  const { data } = await save(page, "Download image");
  const result = await look(page, data, [
    [0.02, 0.1],
    [0.98, 0.1],
    [0.02, 0.9],
  ]);
  expect(result).toEqual({ width: 599, height: 799, pixels: [red, red, blue] });
});

test("the image turns, and the result with it", async ({ page }) => {
  await edit(page);
  await button(page, "Turn right").click();
  await expect(size(page, "800×1200")).toBeVisible();
  // Turning alone is a reason to save.
  await button(page, "Crop image").click();
  const once = await look(page, (await save(page, "Download image")).data, [
    [0.1, 0.1],
    [0.9, 0.1],
    [0.1, 0.9],
    [0.9, 0.9],
  ]);
  expect(once).toEqual({
    width: 800,
    height: 1200,
    pixels: [blue, red, yellow, green],
  });

  await button(page, "Change the crop").click();
  await expect(size(page, "800×1200")).toBeVisible();
  await button(page, "Turn right").click();
  await page.getByRole("radio", { name: "Square" }).check();
  await expect(size(page, "800×800")).toBeVisible();
  await button(page, "Crop image").click();
  const twice = await look(page, (await save(page, "Download image")).data, [
    [0.1, 0.1],
    [0.9, 0.9],
  ]);
  expect(twice).toEqual({ width: 800, height: 800, pixels: [yellow, red] });
});

for (const [name, width, height] of [
  ["Square", 800, 800],
  ["4:3", 1067, 800],
  ["16:9", 1200, 675],
  ["4×6", 533, 800],
] as const) {
  test(`${name} keeps its ratio, also while a corner moves`, async ({
    page,
  }) => {
    await edit(page);
    await page.getByRole("radio", { name, exact: true }).check();
    await expect(size(page, `${width}×${height}`)).toBeVisible();
    const from = await centre(page, "Bottom right corner");
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 80, from.y - 20, { steps: 5 });
    await page.mouse.up();
    await button(page, "Crop image").click();
    const result = await look(page, (await save(page, "Download image")).data);
    expect(result.width).toBeLessThan(width);
    expect(result.width / result.height).toBeCloseTo(width / height, 1);
  });
}

test("one button switches the ratio between upright and wide", async ({
  page,
}) => {
  await edit(page);
  const crop = button(page, "Crop image");
  const place = async () => (await crop.boundingBox())!.y;
  const before = await place();
  const upright = button(page, "Switch to upright");
  const wide = button(page, "Switch to wide");
  const choose = (name: string) =>
    page.getByRole("radio", { name, exact: true }).check();
  // A free frame and a square have no direction.
  for (const name of ["Free", "Square"]) {
    await choose(name);
    await expect(upright.or(wide)).toHaveCount(0);
  }

  for (const [name, first, switched, sizes] of [
    ["4:3", upright, "3:4", ["1067×800", "600×800"]],
    ["16:9", upright, "9:16", ["1200×675", "450×800"]],
    ["4×6", wide, "6×4", ["533×800", "1200×800"]],
  ] as const) {
    const back = first === upright ? wide : upright;
    await choose(name);
    await expect(size(page, sizes[0])).toBeVisible();
    await first.click();
    await expect(
      page.getByRole("radio", { name: switched, exact: true }),
    ).toBeChecked();
    await expect(size(page, sizes[1])).toBeVisible();
    await back.click();
    await expect(size(page, sizes[0])).toBeVisible();
    await expect(page.getByRole("radio", { name, exact: true })).toBeChecked();
    // The page below the editor never jumps.
    expect(await place()).toBe(before);
  }
  await expect(page.getByRole("radio")).toHaveCount(5);
});

test("a switched ratio works with the keyboard, holds, and is saved", async ({
  page,
}) => {
  await edit(page);
  await page.getByRole("radio", { name: "4:3" }).check();
  await page.keyboard.press("Tab");
  await expect(button(page, "Switch to upright")).toBeFocused();
  await page.keyboard.press("Enter");
  // The same button keeps the focus, and now it leads back.
  await expect(button(page, "Switch to wide")).toBeFocused();

  const from = await centre(page, "Bottom right corner");
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 60, from.y - 20, { steps: 5 });
  await page.mouse.up();
  await button(page, "Crop image").click();
  const { data } = await save(page, "Download image");
  const { width, height } = await look(page, data);
  expect(height).toBeLessThan(800);
  expect(width / height).toBeCloseTo(3 / 4, 2);

  await button(page, "Change the crop").click();
  await expect(page.getByRole("radio", { name: "3:4" })).toBeChecked();
  await expect(size(page, `${width}×${height}`)).toBeVisible();
  // Turning the image keeps the direction of the frame.
  await button(page, "Turn right").click();
  await expect(page.getByRole("radio", { name: "3:4" })).toBeChecked();
  const [w, h] = (await size(page, "×").first().innerText())
    .split("×")
    .map(Number);
  expect(w / h).toBeCloseTo(3 / 4, 1);
});

test("the editor opens again where the frame is", async ({ page }) => {
  await edit(page, "chat.png", quartersPng(300, 3000));
  await corner(page, "Frame").focus();
  for (let step = 0; step < 90; step += 1) {
    await page.keyboard.press("ArrowDown");
  }
  const middle = async () => {
    const frame = (await corner(page, "Frame").boundingBox())!;
    return frame.y + frame.height / 2;
  };
  const expectFrameInView = async () => {
    const box = (await stage(page).boundingBox())!;
    expect(await middle()).toBeGreaterThan(box.y);
    expect(await middle()).toBeLessThan(box.y + box.height);
  };
  await expectFrameInView();
  await button(page, "Crop image").click();
  await button(page, "Change the crop").click();
  await expect(corner(page, "Frame")).toBeVisible();
  await expectFrameInView();
});

test("a photo that lies on its side is cropped as people see it", async ({
  page,
}) => {
  await edit(page, "iphone.jpg", fixture("iphone.jpg"));
  await expect(size(page, "600×800")).toBeVisible();
  await page.getByRole("radio", { name: "Square" }).check();
  await button(page, "Crop image").click();
  const { name, data } = await save(page, "Download image");
  expect(name).toBe("iphone-cropped.jpg");
  // Green above and blue below, as in the upright photo.
  const { width, pixels } = await look(page, data, [
    [0.5, 0.1],
    [0.5, 0.9],
  ]);
  expect(width).toBe(600);
  expect(pixels[0][1]).toBeGreaterThan(pixels[0][2]);
  expect(pixels[1][2]).toBeGreaterThan(pixels[1][1]);
});

test("transparency stays", async ({ page }) => {
  await edit(page, "logo.png", transparentPng(400, 200));
  await page.getByRole("radio", { name: "Square" }).check();
  await button(page, "Crop image").click();
  const { data } = await save(page, "Download image");
  const { pixels } = await look(page, data, [[0.9, 0.5]]);
  expect(pixels[0][3]).toBe(0);
});

test("without a selection, the page asks for one", async ({ page }) => {
  await edit(page);
  await button(page, "Crop image").click();
  await expect(page.getByRole("alert")).toContainText(
    "The frame is around the whole image.",
  );
  await page.getByRole("radio", { name: "Square" }).check();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a problem keeps the editor as it was", async ({ page }) => {
  await edit(page);
  await page.getByRole("radio", { name: "4:3" }).check();
  await button(page, "Switch to upright").click();
  await page.route("**/assets/worker-*.js", (route) => route.abort());
  await button(page, "Crop image").click();
  await expect(page.getByRole("alert")).toHaveText(
    "The tool did not finish loading",
  );
  await page.unroute("**/assets/worker-*.js");
  await button(page, "Change the crop").click();
  await expect(page.getByRole("radio", { name: "3:4" })).toBeChecked();
  await expect(size(page, "600×800")).toBeVisible();
  await button(page, "Crop image").click();
  await expect(title(page, "The image is ready")).toBeVisible();
});

test("a damaged image and a wrong file have a clear message", async ({
  page,
}) => {
  await openTool(page, "image-crop");
  await input(page).setInputFiles(
    image("cut.jpg", fixture("photo.jpg").subarray(0, 500_000)),
  );
  await expect(page.getByRole("alert")).toHaveText(
    "The image could not be opened",
  );
  await input(page).setInputFiles(image("a.jpg", Buffer.from("%PDF-1.7 no")));
  await expect(page.getByRole("alert")).toHaveText(
    "This type of file is not supported",
  );
  await expect(
    page.getByText("This tool accepts HEIC, JPG, PNG and WebP images."),
  ).toBeVisible();
});

for (const locale of ["ar", "en"] as const) {
  const run = locale === "ar" ? "قص الصورة" : "Crop image";
  test(`${locale}: every step fits every screen`, async ({ page }) => {
    test.setTimeout(60_000);
    await openTool(page, "image-crop", locale);
    await checkEverySize(page);
    await input(page).setInputFiles(
      image("مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_الدكتور_final_v7.jpeg"),
    );
    await expect(stage(page).locator("img")).toBeVisible();
    await checkEverySize(page);
    // The longest caption, the button beside it, and the switched name.
    await page.getByRole("radio").nth(4).check();
    await checkEverySize(page);
    await button(page, /^(تبديل|Switch)/).click();
    await checkEverySize(page);
    await button(page, run).click();
    const download = button(page, locale === "ar" ? /^تنزيل/ : /^Download/);
    await expectOnFirstScreen(page, download);
    await checkEverySize(page);
  });
}
