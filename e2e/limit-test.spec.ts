import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { previewUrl } from "./servers";

// The phone test page, with small images in place of the large ones.
const photo = readFileSync("e2e/fixtures/photo.jpg");
const step = (series: string, size: number) => ({
  file: `${series}-${size}.jpg`,
  series,
  label: `${size} ${series === "pixels" ? "MP" : "MB"}`,
  pixels: size * 1e6,
  bytes: size * 1e6,
});
const steps = [
  step("pixels", 12),
  step("pixels", 24),
  step("pixels", 36),
  step("bytes", 10),
  step("bytes", 25),
];

async function open(page: Page) {
  const asked: string[] = [];
  await page.route("**/limit-images/*", async (route) => {
    const name = route.request().url().split("/").at(-1)!;
    if (name === "images.json") return route.fulfill({ json: steps });
    asked.push(name);
    return route.fulfill({ body: photo, contentType: "image/jpeg" });
  });
  await page.goto(`${previewUrl}/limit-test`, { waitUntil: "networkidle" });
  return asked;
}
const row = (page: Page, label: string) =>
  page.getByRole("row").filter({ hasText: label });

test("runs every step and suggests one below the highest", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText("Finished.")).toBeVisible({ timeout: 25_000 });
  await expect(page.getByText("Pixels: 24 MP")).toBeVisible();
  await expect(page.getByText("File size: 10 MB")).toBeVisible();
  await expect(row(page, "36 MP")).toContainText("passed");
});

test("a crash is remembered, and stops only its own series", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("limit-test")) return;
    localStorage.setItem(
      "limit-test",
      JSON.stringify({
        running: "pixels-24.jpg",
        times: { "pixels-12.jpg": [1, 1, 1] },
        results: { "pixels-12.jpg": "passed" },
      }),
    );
  });
  const asked = await open(page);
  await expect(row(page, "24 MP")).toContainText("crashed");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Finished.")).toBeVisible({ timeout: 25_000 });
  expect(asked).toEqual(["bytes-10.jpg", "bytes-25.jpg"]);
  await expect(row(page, "36 MP")).toContainText("not needed");
});

test("works on an address without HTTPS", async ({ page }) => {
  // On plain HTTP the browser removes these. Localhost keeps them.
  await page.addInitScript(() => {
    Object.defineProperty(window, "isSecureContext", { value: false });
    for (const name of ["storage", "wakeLock", "locks", "serviceWorker"]) {
      Object.defineProperty(navigator, name, { value: undefined });
    }
    Object.defineProperty(crypto, "randomUUID", { value: undefined });
    Object.defineProperty(crypto, "subtle", { value: undefined });
  });
  await open(page);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(row(page, "12 MP")).toContainText("passed", { timeout: 20_000 });
});
