import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRef,
  PDFString,
} from "pdf-lib";
import { describe, expect, test } from "vitest";

import {
  openPdf,
  drawPdf,
  pdfFixture as fixture,
  readPdf as look,
} from "../../../e2e/read-pdf";
import { assemble, inspect, type PagePick } from "./document";

const merge = (names: string[], picks: PagePick[]) =>
  assemble((file) => Promise.resolve(fixture(names[file])), picks);
const pages = (file: number, count: number): PagePick[] =>
  Array.from({ length: count }, (_, page) => ({ file, page, turns: 0 }));

const problemOf = (name: string) =>
  inspect(fixture(name)).then(
    () => "none",
    (error: { problem: string }) => error.problem,
  );

describe("looking at a file", () => {
  test("pages are measured as people see them", async () => {
    const { pages: sizes } = await inspect(fixture("mixed-sizes"));
    expect(
      sizes.map(({ width, height }) => [width, height].map(Math.round)),
    ).toEqual([
      [842, 595], // A portrait page that is turned by its own mark.
      [842, 595],
      [283, 227],
    ]);
    expect((await inspect(fixture("hundred"))).pages).toHaveLength(100);
  });

  test("a password, damage and other files each have their own reason", async () => {
    expect(await problemOf("password")).toBe("password");
    expect(await problemOf("damaged")).toBe("damaged");
    // New files hide their objects, so only the note at the end can be read.
    const hidden = (note: string) =>
      inspect(
        new TextEncoder().encode(
          `%PDF-1.7\n1 0 obj <</Type/ObjStm/N 9/First 9>> stream\n\u0001\u0002\nendstream\ntrailer <<${note}>>`,
        ),
      );
    await expect(hidden("/Root 2 0 R /Encrypt 7 0 R")).rejects.toMatchObject({
      problem: "password",
    });
    await expect(hidden("/EncryptMetadata false")).rejects.toMatchObject({
      problem: "damaged",
    });
    await expect(inspect(new Uint8Array())).rejects.toMatchObject({
      problem: "empty",
    });
    await expect(
      inspect(new TextEncoder().encode("PK a Word file")),
    ).rejects.toMatchObject({ problem: "not-pdf" });
  });

  test("a large file without any objects is refused at once", async () => {
    const garbage = new Uint8Array(20_000_000).fill(65);
    garbage.set(new TextEncoder().encode("%PDF-1.7\n"));
    const start = performance.now();
    await expect(inspect(garbage)).rejects.toMatchObject({
      problem: "damaged",
    });
    expect(performance.now() - start).toBeLessThan(1000);
  });

  test.each([
    [
      "arabic",
      { form: false, answers: false, bookmarks: false, signature: false },
    ],
    [
      "bookmarks",
      { form: false, answers: false, bookmarks: true, signature: false },
    ],
    [
      "form",
      { form: true, answers: false, bookmarks: false, signature: false },
    ],
    [
      "signed",
      { form: false, answers: false, bookmarks: false, signature: true },
    ],
  ])("%s says what a new file would lose", async (name, loses) => {
    expect((await inspect(fixture(name))).loses).toEqual(loses);
  });
});

describe("putting pages together", () => {
  test("Arabic text stays the same text, in the order of the files", async () => {
    const names = ["arabic", "hundred"];
    const made = await look(
      await merge(names, [...pages(0, 3), ...pages(1, 100)]),
    );
    const before = await Promise.all(names.map((name) => look(fixture(name))));
    expect(made).toHaveLength(103);
    expect(made.map(({ text }) => text)).toEqual(
      before.flat().map(({ text }) => text),
    );
    expect(made[0].text).toMatch(/[\u0600-\u06ff]{4}/);
  });

  test("every page looks exactly like the original", async () => {
    const names = ["arabic", "mixed-sizes", "layers"];
    const made = await merge(names, [
      ...pages(0, 3),
      ...pages(1, 3),
      ...pages(2, 1),
    ]);
    const originals = await Promise.all(
      names.map((name) => drawPdf(fixture(name))),
    );
    const now = await drawPdf(made);
    const before = originals.flat();
    expect(now).toHaveLength(before.length);
    now.forEach((page, index) => {
      expect(page.some((value) => value < 128)).toBe(true);
      expect(page.equals(before[index])).toBe(true);
    });
  });

  test("the pages are copied, not made again", async () => {
    const source = await PDFDocument.load(fixture("arabic"));
    const made = await PDFDocument.load(await merge(["arabic"], pages(0, 3)));
    const drawing = (doc: PDFDocument, page: number) =>
      String(doc.getPage(page).node.Contents());
    const bytes = await merge(["arabic"], pages(0, 3));
    expect(drawing(made, 0)).toBe(drawing(source, 0));
    expect(bytes.length).toBeLessThan(fixture("arabic").length * 1.05);
  });

  test("any order, sizes stay, and turns add up", async () => {
    const made = await look(
      await merge(
        ["mixed-sizes", "arabic"],
        [
          { file: 0, page: 2, turns: 1 },
          { file: 1, page: 0, turns: 0 },
          { file: 0, page: 0, turns: 3 },
          { file: 0, page: 1, turns: 0 },
        ],
      ),
    );
    expect(made.map(({ rotate }) => rotate)).toEqual([90, 0, 0, 0]);
    expect(made.map(({ size }) => size)).toEqual([
      [227, 283],
      [596, 843],
      [595, 842],
      [842, 595],
    ]);
  });

  test("links lead to the right page, also after a new order", async () => {
    const [index, second, third] = pages(0, 3);
    const made = await look(
      await merge(
        ["bookmarks", "arabic"],
        [{ file: 1, page: 0, turns: 0 }, third, index, second],
      ),
    );
    expect(made[2].links).toEqual([4, 2, "https://example.com/"]);
  });

  test("a deleted page is gone, also when a link leads to it", async () => {
    const bytes = await merge(["bookmarks"], [pages(0, 3)[0]]);
    const [page] = await look(bytes);
    expect(page.links).toEqual([null, null, "https://example.com/"]);
    // Everything in the file, not only what a program shows.
    const doc = await PDFDocument.load(bytes);
    const kinds = doc.context
      .enumerateIndirectObjects()
      .map(([, object]) => object.constructor.name);
    expect(kinds.filter((kind) => kind === "PDFPageLeaf")).toHaveLength(1);
    expect(bytes.length).toBeLessThan(fixture("bookmarks").length);
  });

  test("what was typed in a form stays visible, as a picture", async () => {
    const [first, second] = await look(await merge(["form"], pages(0, 2)));
    expect(first.kinds).toEqual(["Stamp", "Stamp"]);
    expect(second.text).toContain("Second page");
    const doc = await PDFDocument.load(await merge(["form"], pages(0, 2)));
    expect(doc.getForm().getFields()).toEqual([]);
  });

  test("a layer that is off stays off", async () => {
    const doc = await openPdf(
      await merge(["arabic", "layers"], [...pages(0, 1), ...pages(1, 1)]),
    );
    const config = await doc.getOptionalContentConfig();
    const groups = Object.values(
      config as unknown as Record<string, { name?: string; visible?: boolean }>,
    );
    const [[, layer]] = [
      ...(config as unknown as Iterable<
        [string, { name: string; visible: boolean }]
      >),
    ];
    expect(groups).toBeDefined();
    expect(layer).toMatchObject({ name: "Hidden", visible: false });
  });

  test("nothing about the student or the tool is added", async () => {
    const text = Buffer.from(await merge(["arabic"], pages(0, 1))).toString(
      "latin1",
    );
    expect(text).not.toMatch(/Producer|Creator|pdf-lib|Author/);
  });
});

/** A page with two answers, stored as a value only, without a drawing of it. */
async function formWithoutPictures(answer: string) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([400, 300]);
  const form = doc.getForm();
  const place = { x: 40, width: 200, height: 30 };
  form.createTextField("answer").addToPage(page, { ...place, y: 200 });
  form.createCheckBox("agree").addToPage(page, { ...place, y: 100 });
  form.getCheckBox("agree").check();
  form.acroForm.dict.set(PDFName.of("NeedAppearances"), doc.context.obj(true));
  const bytes = await doc.save();
  const value = PDFName.of("V");
  const plain = await PDFDocument.load(bytes);
  for (const field of plain.getForm().getFields()) {
    if (field.getName() === "answer") {
      field.acroField.dict.set(value, PDFHexString.fromText(answer));
    }
    for (const widget of field.acroField.getWidgets()) {
      widget.dict.delete(PDFName.of("AP"));
    }
  }
  return plain.save({ updateFieldAppearances: false });
}
const only = { file: 0, page: 0, turns: 0 };

describe("a form that stores its answers without a picture of them", () => {
  test("the answers are still there to see", async () => {
    const source = await formWithoutPictures("Student 42");
    expect((await inspect(source)).loses).toMatchObject({ form: true });
    const bytes = await assemble(() => Promise.resolve(source), [only]);
    const doc = await PDFDocument.load(bytes);
    const notes = doc.getPage(0).node.Annots();
    expect(notes?.size()).toBe(2);
    for (let index = 0; index < 2; index += 1) {
      expect(notes?.lookup(index, PDFDict).has(PDFName.of("AP"))).toBe(true);
    }
    // Two drawings that are not empty: the text, and the mark of the box.
    const [pixels] = await drawPdf(bytes);
    const dark = (top: number, bottom: number) => {
      const width = 600 * 4;
      const part = pixels.subarray(top * 1.5 * width, bottom * 1.5 * width);
      return part.some((value, at) => at % 4 !== 3 && value < 60);
    };
    expect(dark(75, 95)).toBe(true);
    expect(dark(175, 195)).toBe(true);
  });

  test("Arabic answers cannot be drawn, and the page says so before", async () => {
    const { loses } = await inspect(await formWithoutPictures("طالب ٤٢"));
    expect(loses).toMatchObject({ form: false, answers: true });
    expect((await inspect(fixture("form"))).loses).toMatchObject({
      form: true,
      answers: false,
    });
  });
});

describe("a wrong entry that has nothing to do with the pages", () => {
  test.each([
    ["Dests", 5],
    ["Names", [1, 2]],
    ["Names", { Dests: [3] }],
    ["Names", { Dests: { Kids: 4, Names: "Wrong" } }],
    ["Names", { Dests: { Kids: [7, "Wrong"] } }],
    ["OCProperties", "Wrong"],
    ["OCProperties", { OCGs: 3, D: [1] }],
    ["OCProperties", { OCGs: [1], D: { OFF: 9, AS: 9 } }],
    ["AcroForm", { Fields: 3, NeedAppearances: true }],
  ])("%s as %j", async (key, value) => {
    const doc = await PDFDocument.load(fixture("bookmarks"));
    // A link that leads to a name, so the list of names is needed.
    const link = doc.getPage(0).node.Annots()?.lookup(0, PDFDict);
    link?.delete(PDFName.of("A"));
    link?.set(PDFName.of("Dest"), PDFString.of("chapter"));
    doc.catalog.set(PDFName.of(key), doc.context.obj(value as string));
    const source = await doc.save({ updateFieldAppearances: false });
    expect((await inspect(source)).pages).toHaveLength(3);
    const made = await assemble(
      () => Promise.resolve(source),
      [0, 1, 2].map((page) => ({ file: 0, page, turns: 0 })),
    );
    expect(await look(made)).toHaveLength(3);
  });

  test("a list of notes on a page that is not a list", async () => {
    const doc = await PDFDocument.load(fixture("arabic"));
    doc.getPage(0).node.set(PDFName.of("Annots"), doc.context.obj(5));
    const source = await doc.save();
    const made = await assemble(() => Promise.resolve(source), [only]);
    expect(await look(made)).toHaveLength(1);
  });
});

test("a layer that a rule hides on the screen is still hidden by it", async () => {
  const doc = await PDFDocument.load(fixture("layers"));
  const { context, catalog } = doc;
  const layers = catalog.lookup(PDFName.of("OCProperties"), PDFDict);
  const group = layers.lookup(PDFName.of("OCGs"), PDFArray).get(0) as PDFRef;
  const view = { ViewState: "OFF" };
  context
    .lookup(group, PDFDict)
    .set(PDFName.of("Usage"), context.obj({ View: view }));
  const rule = { Event: "View", Category: ["View"], OCGs: [group] };
  layers.set(PDFName.of("D"), context.obj({ AS: [rule] }));
  const source = await doc.save();

  const names = [fixture("arabic"), source];
  const made = await PDFDocument.load(
    await assemble(
      (file) => Promise.resolve(names[file]),
      [only, { file: 1, page: 0, turns: 0 }],
    ),
  );
  const now = made.catalog.lookup(PDFName.of("OCProperties"), PDFDict);
  const [copy] = now.lookup(PDFName.of("OCGs"), PDFArray).asArray();
  const rules = now
    .lookup(PDFName.of("D"), PDFDict)
    .lookup(PDFName.of("AS"), PDFArray);
  expect(rules.size()).toBe(1);
  const kept = rules.lookup(0, PDFDict);
  expect(kept.lookup(PDFName.of("Event"))).toBe(PDFName.of("View"));
  expect(kept.lookup(PDFName.of("OCGs"), PDFArray).asArray()).toEqual([copy]);
  expect(String(made.context.lookup(copy, PDFDict))).toContain("ViewState");
});
