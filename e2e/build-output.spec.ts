import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { locales } from "../app/i18n/locales";
import { publicPaths } from "../app/site/public-paths";
import { toolPath } from "../app/site/paths";
import { tools } from "../app/tools/registry";
import { unzip } from "./unzip";

// Checks the real build, the one that gets deployed.
const root = "build/client";
const listFiles = () =>
  readdirSync(root, { recursive: true, encoding: "utf8" }).map((file) =>
    file.replaceAll("\\", "/"),
  );
const files = listFiles();
const read = (file: string) => readFileSync(join(root, file), "utf8");

test("the build has exactly the public pages, / and 404.html", () => {
  const live = tools.filter((tool) => tool.status === "live");
  const expected = [
    "index.html",
    "404.html",
    ...publicPaths(live).map((path) => `${path.slice(1)}/index.html`),
  ];

  const html = files.filter((file) => file.endsWith(".html"));
  expect(html.sort()).toEqual(expected.sort());
});

test("no page links to an unfinished tool", () => {
  const planned = tools.filter((tool) => tool.status === "planned");
  for (const file of files.filter((name) => name.endsWith(".html"))) {
    for (const tool of planned) {
      for (const locale of locales) {
        expect(read(file)).not.toContain(toolPath(locale, tool.slug));
      }
    }
  }
});

test("phones do not download the text of every tool", () => {
  const scripts = files.filter((file) => file.endsWith(".js"));
  expect(scripts.length).toBeGreaterThan(0);
  for (const file of scripts) {
    for (const tool of tools) {
      expect(read(file)).not.toContain(tool.text.en.faq[0].answer);
    }
  }
});

test("image compress works in the real build", async ({ page }) => {
  await page.goto(toolPath("ar", "image-compress"), {
    waitUntil: "networkidle",
  });
  const photo = "e2e/fixtures/photo.jpg";
  await page.locator("main input[type=file]").setInputFiles([photo, photo]);
  await page.getByRole("button", { name: "ضغط صورتين" }).click();
  await expect(
    page.getByRole("heading", { name: "الصورتان جاهزتان" }),
  ).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "تنزيل صورتين في ملف ZIP" }).click(),
  ]);
  const names = unzip(readFileSync(await download.path())).map(
    ({ name }) => name,
  );
  expect(names).toEqual(["photo-compressed.jpg", "photo-compressed (2).jpg"]);
});

test("the HEIC decoder is its own file, unmodified, with its license", () => {
  const [decoder, ...others] = files.filter((file) =>
    file.includes("libheif-"),
  );
  expect(others).toEqual([]);
  expect(
    readFileSync(join(root, decoder)).equals(
      readFileSync("node_modules/libheif-js/libheif-wasm/libheif-bundle.mjs"),
    ),
  ).toBe(true);
  expect(read("licenses/libheif.txt")).toContain("LESSER GENERAL PUBLIC");
});

test("the ZIP code and the HEIC decoder load only when they are needed", async ({
  page,
}) => {
  const loaded: string[] = [];
  page.context().on("request", (request) => {
    const part = /client-zip|libheif/.exec(request.url());
    if (part) loaded.push(part[0]);
  });
  const resize = async (...names: string[]) => {
    await page.goto(toolPath("en", "image-resize"), {
      waitUntil: "networkidle",
    });
    await page
      .locator("main input[type=file]")
      .setInputFiles(names.map((name) => join("e2e/fixtures", name)));
    await page.getByRole("radio", { name: "50%" }).check();
    await page.getByRole("button", { name: /^Resize / }).click();
    await page
      .getByRole("button", { name: /^Download/ })
      .first()
      .waitFor();
    return loaded.splice(0);
  };
  expect(await resize("photo.jpg")).toEqual([]);
  expect(await resize("photo.jpg", "iphone.jpg")).toEqual(["client-zip"]);
  expect(await resize("iphone.heic")).toEqual(["libheif"]);
});

test("the PDF tools work in the real build, and load PDF.js late", async ({
  page,
}) => {
  const library: string[] = [];
  page.on("request", (request) => {
    if (/\/pdf(\.|-[\w-]{8}\.js)/.test(request.url()))
      library.push(request.url());
  });
  await page.goto(toolPath("ar", "pdf-merge-split"), {
    waitUntil: "networkidle",
  });
  await page
    .locator("main input[type=file]")
    .setInputFiles([
      "e2e/fixtures/pdf/arabic.pdf",
      "e2e/fixtures/pdf/hundred.pdf",
    ]);
  await page.getByRole("button", { name: "دمج ملفين" }).click();
  await expect(page.getByRole("heading", { name: "الملف جاهز" })).toBeVisible();
  expect(library).toEqual([]);
  await page.getByRole("button", { name: "تغيير الترتيب" }).click();
  await page.getByRole("button", { name: "اختيار الصفحات وترتيبها" }).click();
  await expect(page.locator("[data-thumbnail] canvas").first()).toBeVisible();
  expect(library.length).toBeGreaterThan(0);

  await page.goto(toolPath("ar", "images-to-pdf"), {
    waitUntil: "networkidle",
  });
  await page
    .locator("main input[type=file]")
    .setInputFiles("e2e/fixtures/photo.jpg");
  await page.getByRole("button", { name: "إنشاء PDF من صورة واحدة" }).click();
  await expect(
    page.getByRole("heading", { name: "ملف PDF جاهز" }),
  ).toBeVisible();
});

test("a HEIC photo opens in the real build", async ({ page }) => {
  await page.goto(toolPath("ar", "image-convert"), {
    waitUntil: "networkidle",
  });
  await page
    .locator("main input[type=file]")
    .setInputFiles("e2e/fixtures/iphone.heic");
  await page.getByRole("button", { name: "تحويل الصورة" }).click();
  await expect(
    page.getByRole("heading", { name: "الصورة جاهزة" }),
  ).toBeVisible();
});

test("nothing from the preview reaches production", () => {
  const text = files.filter((file) => /\.(html|js|css|data)$/.test(file));
  for (const file of text) {
    expect(read(file)).not.toMatch(
      /رقم مؤقت|not tested yet|\/preview\/|limit-test|limit-images/,
    );
  }
  expect(
    files.filter((file) => /sample|preview|limit-test/.test(file)),
  ).toEqual([]);
});

test("a build with NODE_ENV=development fails and publishes nothing", () => {
  const build = spawnSync("npm run build", {
    shell: true,
    encoding: "utf8",
    env: { ...process.env, NODE_ENV: "development" },
  });

  expect(build.status).not.toBe(0);
  expect(build.stdout + build.stderr).toContain(
    'NODE_ENV is "development", but a build needs "production"',
  );

  const after = listFiles();
  expect(after.sort()).toEqual([...files].sort());
  for (const tool of tools.filter(({ status }) => status === "planned")) {
    expect(after.filter((file) => file.includes(tool.slug))).toEqual([]);
  }
});
