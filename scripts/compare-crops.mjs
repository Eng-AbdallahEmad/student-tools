// npm run compare-crops [folder]: compresses the photos in test-photos/ in
// three orders, with the real engine, and writes crops of the same place to
// test-photos/compare/index.html. Nothing leaves this computer, and git ignores
// the whole folder.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { chromium } from "@playwright/test";
import { createServer } from "vite";

const folder = resolve(process.argv[2] ?? "test-photos");
const targets = [500_000, 200_000];
/** firstQuality in search.ts. This number decides the order. */
const orders = [
  { quality: 0.6, name: "A: larger, lower quality" },
  { quality: 0.75, name: "B: balanced" },
  { quality: 0.85, name: "C: smaller, higher quality" },
];

const files = await readdir(folder).catch(() => []);
const photos = files.filter((name) => /\.(jpe?g|png|webp)$/i.test(name));
const skipped = files.filter((name) => /\.(heic|heif|avif)$/i.test(name));
if (skipped.length > 0) {
  console.log("Not supported, skipped:", skipped.join(", "));
}
if (photos.length === 0) {
  console.error(`There are no JPG, PNG or WebP photos in ${folder}`);
  process.exit(1);
}

const vite = await createServer({
  configFile: false,
  appType: "custom",
  logLevel: "error",
  server: { port: 4195, strictPort: true, ws: false },
  plugins: [
    {
      name: "photos",
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          const { pathname } = new URL(request.url, "http://localhost");
          if (pathname === "/") {
            response.setHeader("Content-Type", "text/html");
            response.end("<!doctype html><title>compare</title>");
          } else if (pathname.startsWith("/photo/")) {
            response.end(await readFile(join(folder, photos[pathname.slice(7)])));
          } else next();
        });
      },
    },
  ],
});
await vite.listen();
const browser = await chromium.launch({ channel: "chrome" });

/** Runs in Chrome. */
async function compare({ index, targets, orders }) {
  const { compressImage, sameStrips } = await import(
    "/app/tools/image-compress/engine.ts"
  );
  const { normalClarity } = await import("/app/tools/image-compress/search.ts");
  const { checkImage } = await import("/app/tools/shared/image-info.ts");
  const file = await (await fetch(`/photo/${index}`)).blob();
  const check = await checkImage(file);
  if (!check.ok) return { problem: check.problem };

  const toUrl = (blob) =>
    new Promise((done) => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result);
      reader.readAsDataURL(blob);
    });
  /** What the file carries beside the picture. */
  const extras = async (blob) => {
    const text = new TextDecoder("latin1").decode(await blob.arrayBuffer());
    const at = text.indexOf("Exif\0\0");
    const exif = at < 0 ? "" : text.slice(at, at + 65_536);
    // The tag that points to the GPS block, in both byte orders.
    const gps = ["\x25\x88\x04\0", "\x88\x25\0\x04"];
    return {
      exif: at >= 0 || text.includes("eXIf"),
      gps: gps.some((tag) => exif.includes(tag)),
      p3: ["Display P3", "D\0i\0s\0p\0l\0a\0y\0 \0P\x003"].some((name) =>
        text.includes(name),
      ),
    };
  };

  const groups = [];
  for (const target of targets) {
    if (file.size < target) continue;
    const versions = [];
    for (const { quality, name } of orders) {
      const start = performance.now();
      const version = await compressImage({
        file,
        info: check.info,
        goal: { by: "size", bytes: target },
        clarity: { ...normalClarity, firstQuality: quality },
      });
      versions.push({
        name,
        blob: version.blob,
        size: `${version.width}×${version.height}`,
        bytes: version.bytes,
        type: version.type,
        extras: await extras(version.blob),
        ms: Math.round(performance.now() - start),
      });
    }
    const strips = await sameStrips([file, ...versions.map((v) => v.blob)]);
    groups.push({
      target,
      original: await toUrl(strips[0]),
      versions: await Promise.all(
        versions.map(async (version, i) => ({
          ...version,
          blob: undefined,
          src: await toUrl(strips[i + 1]),
        })),
      ),
    });
  }
  return { info: check.info, bytes: file.size, extras: await extras(file), groups };
}

const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const kb = (bytes) => `${Math.round(bytes / 1000)} KB`;
const sections = [];
// Two at a time: faster, and still light on memory.
const results = new Array(photos.length);
let nextPhoto = 0;
async function helper() {
  const page = await browser.newPage();
  await page.goto("http://localhost:4195/");
  while (nextPhoto < photos.length) {
    const index = nextPhoto++;
    results[index] = await page.evaluate(compare, { index, targets, orders });
  }
}
await Promise.all([helper(), helper()]);

photos.forEach((name, index) => {
  const result = results[index];
  if (result.problem) {
    console.log(name, "refused:", result.problem);
    return;
  }
  const { info, bytes, extras, groups } = result;
  const flags = (e) =>
    [e.exif && "EXIF", e.gps && "GPS", e.p3 && "Display P3"]
      .filter(Boolean)
      .join(", ") || "none";
  console.log(
    `\n${name}: ${info.width}x${info.height}, ${kb(bytes)}, carries: ${flags(extras)}`,
  );
  for (const { target, original, versions } of groups) {
    for (const v of versions) {
      console.log(
        `  ${kb(target)} ${v.name}: ${v.size} ${v.type}, ${kb(v.bytes)}${v.bytes < target ? "" : " (missed)"}, ${v.ms} ms, carries: ${flags(v.extras)}`,
      );
    }
    sections.push(
      `<h2>${escape(name)}, under ${kb(target)}</h2><div class="row">` +
        `<figure><img src="${original}"><figcaption>Original, ${info.width}×${info.height}, ${kb(bytes)}</figcaption></figure>` +
        versions
          .map(
            (v) =>
              `<figure><img src="${v.src}"><figcaption>${v.name}<br>${v.size}, ${kb(v.bytes)}${v.bytes < target ? "" : ", missed"}</figcaption></figure>`,
          )
          .join("") +
        "</div>",
    );
  }
});

const output = join(folder, "compare");
await mkdir(output, { recursive: true });
await writeFile(
  join(output, "index.html"),
  `<!doctype html><meta charset="utf-8"><title>Which order looks best?</title>
<style>body{font:16px system-ui;margin:24px}.row{display:grid;grid-template-columns:1fr 1fr;gap:16px;max-width:1320px}
figure{margin:0}img{width:100%;display:block;border:1px solid #999}</style>${sections.join("")}`,
);
const page = await browser.newPage({ viewport: { width: 1370, height: 900 } });
await page.goto(`file:///${join(output, "index.html").replaceAll("\\", "/")}`);
await page.screenshot({ path: join(output, "crops.png"), fullPage: true });
await browser.close();
await vite.close();
console.log(`\nCrops: ${join(output, "index.html")}`);
