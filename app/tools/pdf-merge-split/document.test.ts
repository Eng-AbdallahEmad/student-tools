import { PDFDocument } from "pdf-lib";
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
    ["arabic", { form: false, bookmarks: false, signature: false }],
    ["bookmarks", { form: false, bookmarks: true, signature: false }],
    ["form", { form: true, bookmarks: false, signature: false }],
    ["signed", { form: false, bookmarks: false, signature: true }],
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
