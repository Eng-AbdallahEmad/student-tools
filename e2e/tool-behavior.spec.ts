import { readFileSync, writeFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { toolPath } from "../app/site/paths";
import { previewPath } from "../app/tools/image-compress/preview/states";
import { previewUrl } from "./servers";

const tool = previewUrl + toolPath("ar", "image-compress");
const KB = 1000;
const image = (name: string) => ({
  name,
  mimeType: "image/jpeg",
  buffer: readFileSync("e2e/fixtures/photo.jpg"),
});
const size = (page: Page, bytes: number) =>
  page.locator(`input[type=radio][value="${bytes}"]`);

/** Holds back every script, like a slow connection. Call the result to go on. */
async function delayScripts(page: Page): Promise<() => void> {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/assets/*.js", async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

test.describe("the chosen size", () => {
  test("stays when a file is chosen", async ({ page }) => {
    await page.goto(tool, { waitUntil: "networkidle" });
    await size(page, 200 * KB).check();
    await page.locator("main input[type=file]").setInputFiles(image("a.jpg"));

    await expect(
      page.getByRole("button", { name: "ضغط الصورة" }),
    ).toBeVisible();
    await expect(size(page, 200 * KB)).toBeChecked();
  });

  test("can change after a file is chosen, with its caption", async ({
    page,
  }) => {
    await page.goto(previewUrl + previewPath("ar", "chosen"), {
      waitUntil: "networkidle",
    });
    await size(page, 200 * KB).check();

    await expect(size(page, 200 * KB)).toBeChecked();
    await expect(page.getByText("المطلوب يساوي 4 دوائر.")).toBeVisible();
  });

  test("stays when it was chosen before the scripts loaded", async ({
    page,
  }) => {
    const release = await delayScripts(page);
    await page.goto(tool, { waitUntil: "commit" });
    await size(page, 200 * KB).check();
    release();

    await page.locator("main input[type=file]").setInputFiles(image("a.jpg"));
    await expect(
      page.getByRole("button", { name: "ضغط الصورة" }),
    ).toBeVisible();
    await expect(size(page, 200 * KB)).toBeChecked();
  });
});

test("a file chosen before the scripts load is used once, then cleared", async ({
  page,
}) => {
  // The input is cleared once for each choice that the page has handled.
  await page.addInitScript(() => {
    const value = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    );
    Object.assign(window, { handled: 0 });
    Object.defineProperty(HTMLInputElement.prototype, "value", {
      ...value,
      set(this: HTMLInputElement, next: string) {
        if (this.type === "file" && this.files?.length) {
          (window as unknown as { handled: number }).handled += 1;
        }
        value?.set?.call(this, next);
      },
    });
  });
  const handled = () =>
    page.evaluate(() => (window as unknown as { handled: number }).handled);

  const release = await delayScripts(page);
  await page.goto(tool, { waitUntil: "commit" });
  await page.locator("main input[type=file]").setInputFiles(image("a.jpg"));
  release();

  await expect(page.getByRole("button", { name: "ضغط الصورة" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(await handled()).toBe(1);

  const input = page.locator("main input[type=file]");
  expect(await input.evaluate((e: HTMLInputElement) => e.files?.length)).toBe(
    0,
  );
  await input.setInputFiles(image("a.jpg"));
  await expect.poll(handled).toBe(2);
});

for (const state of ["empty", "chosen", "working", "done", "error"] as const) {
  test(`dropping a file on the page while ${state} changes nothing`, async ({
    page,
  }, testInfo) => {
    const url =
      state === "empty" ? tool : previewUrl + previewPath("ar", state);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(url, { waitUntil: "networkidle" });
    const before = await page.locator("main").innerText();
    const file = testInfo.outputPath("dropped.png");
    writeFileSync(file, Buffer.alloc(64));

    // A real drop from the desktop, over the title and not over the drop area.
    const box = await page.locator("h1").boundingBox();
    const client = await page.context().newCDPSession(page);
    for (const type of ["dragEnter", "dragOver", "drop"] as const) {
      await client.send("Input.dispatchDragEvent", {
        type,
        x: (box?.x ?? 0) + 20,
        y: (box?.y ?? 0) + 20,
        data: { items: [], files: [file], dragOperationsMask: 1 },
      });
    }
    await page.waitForTimeout(500);

    expect(page.context().pages()).toHaveLength(1);
    expect(page.url()).toBe(url);
    expect(await page.locator("main").innerText()).toBe(before);
  });
}

test("high contrast shows what is left stronger than what is erased", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(previewUrl + previewPath("en", "target-missed"), {
    waitUntil: "networkidle",
  });
  // The erased bubbles rub out first, which takes less than a second.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map(({ finished }) => finished)),
  );
  const fills = await page
    .locator("main [aria-hidden=true] > .rounded-full")
    .evaluateAll((bubbles) =>
      bubbles.map((bubble) => getComputedStyle(bubble).backgroundColor),
    );
  const paper = await page
    .locator("body")
    .evaluate((body) => getComputedStyle(body).backgroundColor);
  const isEmpty = (fill: string) =>
    fill === paper || /^rgba\(.*, 0\)$/.test(fill);

  expect(fills).toHaveLength(100);
  // 3 inside the target and 2 above it are filled, each in its own color.
  expect(fills.slice(0, 5).some(isEmpty)).toBe(false);
  expect(fills[0]).not.toBe(fills[4]);
  expect(fills.slice(5).every(isEmpty)).toBe(true);
});
