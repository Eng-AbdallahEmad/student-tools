/* global document */
// Makes the PDF fixtures of the tests. Run it only to change them:
// node e2e/fixtures/pdf/make.mjs
// Every text here is made up. Chrome prints the pages with the site's own fonts,
// so the Arabic letters are shaped and can be selected, as in real files.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFString,
} from "pdf-lib";

const folder = dirname(fileURLToPath(import.meta.url));
const save = (name, bytes) => {
  writeFileSync(join(folder, name), bytes);
  console.log(name, bytes.length);
};
const font = (name) =>
  readFileSync(join(folder, "../../../app/fonts", name)).toString("base64");

const style = `
  @font-face { font-family: A; src: url(data:font/woff2;base64,${font("almarai-arabic-400.woff2")}); unicode-range: U+0600-06FF; }
  @font-face { font-family: A; src: url(data:font/woff2;base64,${font("almarai-latin-400.woff2")}); unicode-range: U+0020-00FF; }
  body { font: 16px/1.8 A; margin: 0; } section { break-after: page; padding: 40px; }
  section:last-child { break-after: auto; } h1 { font-size: 26px; }
  .box { width: 220px; height: 90px; background: #0b7048; }`;

const browser = await chromium.launch({ channel: "chrome" });
async function print(html, options = {}) {
  const page = await browser.newPage();
  await page.setContent(
    `<!doctype html><html lang="ar" dir="rtl"><title></title><style>${style}${options.css ?? ""}</style>${html}</html>`,
  );
  await page.evaluate(() => document.fonts.ready);
  const pdf = await page.pdf({
    format: "A4",
    printBackground: true,
    ...options.pdf,
  });
  await page.close();
  return pdf;
}

const lecture = [
  "مقدمة في الإحصاء",
  "الاحتمالات والمتغيّرات العشوائية",
  "التوزيع الطبيعي، σ = 1.5",
];
save(
  "arabic.pdf",
  await print(
    lecture
      .map(
        (title, index) =>
          `<section><h1>${title}</h1><p>المحاضرة ${index + 1}: هذا نصٌّ عربيٌّ مُشَكَّل، ومعه English words والأرقام 1-3, 7.</p><div class="box"></div></section>`,
      )
      .join(""),
  ),
);

// Portrait, landscape and small pages, and one that is turned by its own mark.
const mixed = await PDFDocument.load(
  await print(
    `<section class="a">صفحة بالطول</section><section class="b">صفحة بالعرض</section><section class="c">صفحة صغيرة</section>`,
    {
      css: "@page a { size: A4 } @page b { size: A4 landscape } @page c { size: 100mm 80mm } .a { page: a } .b { page: b } .c { page: c }",
      pdf: { preferCSSPageSize: true, format: undefined },
    },
  ),
);
mixed.getPage(0).node.set(PDFName.of("Rotate"), PDFNumber.of(90));
save("mixed-sizes.pdf", await mixed.save());

save(
  "hundred.pdf",
  await print(
    Array.from(
      { length: 100 },
      (_, index) => `<section><h1>الصفحة رقم ${index + 1}</h1></section>`,
    ).join(""),
  ),
);

// Links between pages, bookmarks, and a text on page 3 that must disappear
// together with its page.
const linked = await print(
  `<section><h1 id="one">الفهرس</h1><p><a href="#two">إلى الصفحة الثانية</a></p><p><a href="#three">إلى الصفحة الثالثة</a></p><p><a href="https://example.com/">example.com</a></p></section>
   <section><h1 id="two">الصفحة الثانية</h1></section>
   <section><h1 id="three">الصفحة الثالثة</h1><p>secret text of page three</p></section>`,
  { pdf: { outline: true, tagged: true } },
);
save("bookmarks.pdf", linked);

const form = await PDFDocument.create();
const sheet = form.addPage([400, 300]);
const field = form.getForm().createTextField("student");
field.setText("Student 42");
field.addToPage(sheet, { x: 40, y: 200, width: 200, height: 30 });
const box = form.getForm().createCheckBox("agree");
box.addToPage(sheet, { x: 40, y: 140, width: 20, height: 20 });
box.check();
const second = form.addPage([400, 300]);
second.drawText("Second page of the form");
save("form.pdf", await form.save());

// Has the marks of a signature, which is all that a tool can look at. It is
// not a real signature.
const signed = await PDFDocument.create();
signed.addPage([400, 300]).drawText("Signed page");
const signature = signed.context.register(
  signed.context.obj({
    FT: "Sig",
    T: PDFString.of("Signature1"),
    V: signed.context.obj({
      Type: "Sig",
      Filter: "Adobe.PPKLite",
      SubFilter: "adbe.pkcs7.detached",
      ByteRange: [0, 10, 20, 10],
      Contents: PDFHexString.of("00".repeat(32)),
    }),
  }),
);
signed.catalog.set(
  PDFName.of("AcroForm"),
  signed.context.obj({ Fields: [signature], SigFlags: 3 }),
);
save("signed.pdf", await signed.save());

// A layer that is switched off. It has to stay invisible.
const layers = await PDFDocument.create();
const layered = layers.addPage([400, 300]);
const layer = layers.context.register(
  layers.context.obj({ Type: "OCG", Name: PDFString.of("Hidden") }),
);
layered.node.set(
  PDFName.of("Resources"),
  layers.context.obj({ Properties: { L1: layer } }),
);
layered.node.set(
  PDFName.of("Contents"),
  layers.context.register(
    layers.context.stream(
      "0 0.44 0.28 rg 40 40 100 100 re f /OC /L1 BDC 0.7 0.07 0.12 rg 200 40 100 100 re f EMC",
    ),
  ),
);
layers.catalog.set(
  PDFName.of("OCProperties"),
  layers.context.obj({ OCGs: [layer], D: { OFF: [layer], Order: [layer] } }),
);
save("layers.pdf", await layers.save());

// ---- A password, with the oldest method of the PDF format (RC4, 40 bits).
// It is far too weak for real use, and good enough to test a message.
const padding = Buffer.from(
  "28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A",
  "hex",
);
const md5 = (...parts) =>
  createHash("md5").update(Buffer.concat(parts)).digest();
function rc4(key, data) {
  const s = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0, j = 0; i < 256; i += 1) {
    j = (j + s[i] + key[i % key.length]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
  }
  let i = 0;
  let j = 0;
  return Buffer.from(data).map((byte) => {
    i = (i + 1) & 255;
    j = (j + s[i]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
    return byte ^ s[(s[i] + s[j]) & 255];
  });
}
async function encrypt(source, password) {
  const doc = await PDFDocument.load(source);
  const pad = (text) =>
    Buffer.concat([Buffer.from(text, "latin1"), padding]).subarray(0, 32);
  const id = md5(Buffer.from("student-tools"));
  const owner = rc4(md5(pad(password)).subarray(0, 5), pad(password));
  const rights = Buffer.alloc(4);
  rights.writeInt32LE(-4);
  const key = md5(pad(password), owner, rights, id).subarray(0, 5);
  const user = rc4(key, padding);

  const lock = (value, objectKey) => {
    const hex = (bytes) =>
      PDFHexString.of(rc4(objectKey, bytes).toString("hex"));
    if (value instanceof PDFDict) {
      for (const [name, child] of value.entries()) {
        const locked = lock(child, objectKey);
        if (locked) value.set(name, locked);
      }
    } else if (value instanceof PDFArray) {
      value.asArray().forEach((child, index) => {
        const locked = lock(child, objectKey);
        if (locked) value.set(index, locked);
      });
    } else if (value instanceof PDFString || value instanceof PDFHexString) {
      return hex(value.asBytes());
    }
  };
  for (const [ref, object] of doc.context.enumerateIndirectObjects()) {
    const number = Buffer.from([
      ref.objectNumber & 255,
      (ref.objectNumber >> 8) & 255,
      (ref.objectNumber >> 16) & 255,
      ref.generationNumber & 255,
      ref.generationNumber >> 8,
    ]);
    const objectKey = md5(key, number).subarray(0, 10);
    if (object instanceof PDFRawStream) {
      lock(object.dict, objectKey);
      doc.context.assign(
        ref,
        PDFRawStream.of(object.dict, rc4(objectKey, object.contents)),
      );
    } else {
      lock(object, objectKey);
    }
  }
  const text = (bytes) => PDFHexString.of(Buffer.from(bytes).toString("hex"));
  doc.context.trailerInfo.Encrypt = doc.context.register(
    doc.context.obj({
      Filter: "Standard",
      V: 1,
      R: 2,
      O: text(owner),
      U: text(user),
      P: -4,
    }),
  );
  doc.context.trailerInfo.ID = doc.context.obj([text(id), text(id)]);
  return doc.save({ useObjectStreams: false });
}
const plain = await PDFDocument.create();
plain.addPage([400, 300]).drawText("Only with the password");
save(
  "password.pdf",
  await encrypt(await plain.save({ useObjectStreams: false }), "student"),
);

const whole = readFileSync(join(folder, "arabic.pdf"));
save("damaged.pdf", whole.subarray(0, Math.floor(whole.length * 0.4)));

await browser.close();
