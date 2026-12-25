import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { checkImage, shownSize } from "./image-info";

const text = (value: string) =>
  [...value].map((letter) => letter.charCodeAt(0));
const be = (value: number, length: number) =>
  Array.from({ length }, (_, i) => (value >>> (8 * (length - 1 - i))) & 0xff);
const le = (value: number, length: number) => be(value, length).reverse();
const fill = (length: number, value = 0) => Array.from({ length }, () => value);
const file = (...bytes: number[]) => new Blob([new Uint8Array(bytes)]);

const segment = (marker: number, body: number[]) => [
  0xff,
  marker,
  ...be(body.length + 2, 2),
  ...body,
];
const frame = (width: number, height: number, marker = 0xc0) =>
  segment(marker, [8, ...be(height, 2), ...be(width, 2), 3, ...fill(9)]);
const jpg = (...parts: number[][]) =>
  file(0xff, 0xd8, ...parts.flat(), ...segment(0xda, fill(20)));

const chunk = (name: string, body: number[]) => [
  ...be(body.length, 4),
  ...text(name),
  ...body,
  0,
  0,
  0,
  0,
];
const png = (colorType: number, ...chunks: number[][]) =>
  file(
    ...text("\x89PNG\r\n\x1a\n"),
    ...chunk("IHDR", [...be(1080, 4), ...be(8000, 4), 8, colorType, 0, 0, 0]),
    ...chunks.flat(),
    ...chunk("IDAT", [1, 2, 3]),
  );
const webp = (name: string, body: number[]) =>
  file(
    ...text("RIFF"),
    ...le(100, 4),
    ...text("WEBP"),
    ...text(name),
    ...le(body.length, 4),
    ...body,
    ...fill(20),
  );

const ok = (
  type: string,
  width: number,
  height: number,
  mayBeTransparent: boolean,
) => ({ ok: true, info: { type, width, height, mayBeTransparent } });
const refused = (problem: string) => ({ ok: false, problem });

describe("HEIC", () => {
  const box = (name: string, body: number[]) => [
    ...be(body.length + 8, 4),
    ...text(name),
    ...body,
  ];
  const size = (width: number, height: number) =>
    box("ispe", [...be(0, 4), ...be(width, 4), ...be(height, 4)]);
  const heic = (brands: string, ...properties: number[][]) =>
    file(
      ...box("ftyp", [
        ...text(brands.slice(0, 4)),
        ...be(0, 4),
        ...text(brands),
      ]),
      ...box("meta", [
        ...be(0, 4),
        ...box("hdlr", fill(20)),
        ...box("iprp", box("ipco", properties.flat())),
      ]),
      ...box("mdat", fill(50)),
    );
  const colors = (name: string) =>
    box("colr", [
      ...text("prof"),
      ...fill(40),
      ...text(name).flatMap((c) => [0, c]),
    ]);

  test("the photo is found among its tiles and its preview", async () => {
    const photo = heic(
      "mif1heic",
      size(512, 512),
      size(4032, 3024),
      size(320, 240),
      colors("Display P3"),
      box("irot", [3]),
    );
    const check = await checkImage(photo);
    if (!check.ok) throw new Error(check.problem);
    expect(shownSize(check.info)).toEqual({ width: 3024, height: 4032 });
    expect(check.info).toMatchObject({
      type: "jpg",
      heic: { wideColor: true },
    });
  });

  describe("only what belongs to the photo counts", () => {
    /** Image 7 is the photo. It has these properties, counted from 1. */
    const linked = (long: boolean, own: number[], ...all: number[][]) => {
      const number = (index: number) =>
        long ? be(0x8000 | index, 2) : [0x80 | index];
      return file(
        ...box("ftyp", [...text("heic"), ...be(0, 4), ...text("heic")]),
        ...box("meta", [
          ...be(0, 4),
          ...box("pitm", [...be(0, 4), ...be(7, 2)]),
          ...box("iprp", [
            ...box("ipco", all.flat()),
            ...box("ipma", [
              ...be(long ? 1 : 0, 4),
              ...be(2, 4),
              ...[...be(3, 2), 1, ...number(1)],
              ...[...be(7, 2), own.length, ...own.flatMap(number)],
            ]),
          ]),
        ]),
        ...box("mdat", fill(50)),
      );
    };
    const cut = (width: number, height: number) =>
      box("clap", [
        ...[...be(width * 2, 4), ...be(2, 4)],
        ...[...be(height, 4), ...be(1, 4)],
        ...fill(16),
      ]);
    const turn = (quarters: number) => box("irot", [quarters]);
    const small = size(9000, 9000); // Belongs to image 3, not to the photo.

    test.each([
      ["its own turn", [2, 3], [turn(1), turn(0)], [3024, 4032]],
      [
        "not the turn of another image",
        [2, 4],
        [turn(1), turn(0)],
        [4032, 3024],
      ],
      ["its cut", [2, 3], [cut(4000, 3000)], [4000, 3000]],
      [
        "a cut and then a turn",
        [2, 3, 4],
        [cut(4000, 3000), turn(3)],
        [3000, 4000],
      ],
      ["two turns", [2, 3, 4], [turn(1), turn(1)], [4032, 3024]],
    ])("%s", async (_, own, more, [width, height]) => {
      for (const long of [false, true]) {
        const check = await checkImage(
          linked(long, own, small, size(4032, 3024), ...more),
        );
        if (!check.ok) throw new Error(check.problem);
        expect(shownSize(check.info)).toEqual({ width, height });
      }
    });
  });

  test.each([
    ["urn:mpeg:hevc:2015:auxid:1", true],
    ["urn:mpeg:mpegB:cicp:systems:auxiliary:alpha", true],
    ["urn:mpeg:hevc:2015:auxid:2", false],
    ["urn:com:apple:photo:2020:aux:hdrgainmap", false],
  ])("a second image called %s means transparency: %s", async (name, alpha) => {
    const second = box("auxC", [...be(0, 4), ...text(name), 0]);
    const check = await checkImage(heic("heic", size(640, 480), second));
    expect(check).toMatchObject({
      ok: true,
      info: { mayBeTransparent: alpha },
    });
  });

  test("normal colors, and no turn", async () => {
    const check = await checkImage(
      heic("heic", size(640, 480), colors("sRGB")),
    );
    expect(check).toEqual({
      ok: true,
      info: {
        type: "jpg",
        width: 640,
        height: 480,
        mayBeTransparent: false,
        heic: { wideColor: false },
      },
    });
  });

  test("a real iPhone photo", async () => {
    const real = new Blob([readFileSync("e2e/fixtures/iphone.heic")]);
    expect(await checkImage(real)).toMatchObject({
      ok: true,
      info: { width: 1512, height: 850, heic: { wideColor: true } },
    });
  });

  test("AVIF, a video and a cut file are refused", async () => {
    expect(await checkImage(heic("avifmif1", size(9, 9)))).toEqual(
      refused("wrong-type"),
    );
    expect(await checkImage(heic("isommp42", size(9, 9)))).toEqual(
      refused("wrong-type"),
    );
    const real = new Blob([readFileSync("e2e/fixtures/iphone.heic")]);
    expect(await checkImage(real.slice(0, 900))).toEqual(refused("damaged"));
  });
});

describe("a JPG that EXIF turns", () => {
  const exif = (orientation: number, number: typeof be, order: string) =>
    segment(0xe1, [
      ...text("Exif\0\0"),
      ...text(order),
      ...number(42, 2),
      ...number(8, 4),
      ...number(2, 2),
      ...[...number(0x010f, 2), ...number(2, 2), ...number(1, 4), 65, 0, 0, 0],
      ...[...number(0x0112, 2), ...number(3, 2), ...number(1, 4)],
      ...[...number(orientation, 2), 0, 0],
      ...number(0, 4),
    ]);

  test.each([
    [1, le, "II", undefined],
    [3, be, "MM", undefined],
    [6, le, "II", true],
    [8, be, "MM", true],
  ])("orientation %i", async (orientation, number, order, turned) => {
    const check = await checkImage(
      jpg(exif(orientation, number, order), frame(4000, 3000)),
    );
    if (!check.ok) throw new Error(check.problem);
    expect(check.info.turned).toBe(turned);
    expect(shownSize(check.info)).toEqual(
      turned ? { width: 3000, height: 4000 } : { width: 4000, height: 3000 },
    );
  });
});

describe("JPG with stray bytes between its segments", () => {
  const exif = segment(0xe1, fill(40));

  test.each([
    ["two zero bytes", [0, 0]],
    ["bytes that look like a marker", [7, 0xff, 0, 9]],
    ["filling before the marker", [0, 0xff, 0xff]],
  ])("%s", async (_, stray) => {
    expect(await checkImage(jpg(exif, stray, frame(2000, 1500)))).toEqual(
      ok("jpg", 2000, 1500, false),
    );
  });

  test("too many of them are damage, and end the search", async () => {
    const image = jpg(exif, fill(70_000), frame(2000, 1500));
    expect(await checkImage(image)).toEqual(refused("damaged"));
  });
});

describe("JPG", () => {
  test("dimensions after a large EXIF block and a color profile", async () => {
    const exif = segment(0xe1, fill(60_000));
    const icc = segment(0xe2, fill(3000));
    const table = segment(0xc4, fill(30, 0xff));
    const image = jpg(exif, icc, table, [0xff], frame(4032, 3024, 0xc2));
    expect(await checkImage(image)).toEqual(ok("jpg", 4032, 3024, false));
  });

  test("without dimensions, or cut in the header, it is damaged", async () => {
    expect(await checkImage(jpg())).toEqual(refused("damaged"));
    const whole = jpg(segment(0xe1, fill(500)), frame(10, 10));
    expect(await checkImage(whole.slice(0, 200))).toEqual(refused("damaged"));
  });
});

describe("PNG", () => {
  test("knows which color types can be transparent", async () => {
    expect(await checkImage(png(2))).toEqual(ok("png", 1080, 8000, false));
    expect(await checkImage(png(6))).toEqual(ok("png", 1080, 8000, true));
    const palette = png(3, chunk("PLTE", [1, 2, 3]), chunk("tRNS", [0]));
    expect(await checkImage(palette)).toEqual(ok("png", 1080, 8000, true));
  });

  test("an animated PNG is refused, not flattened", async () => {
    const animated = png(6, chunk("acTL", fill(8)));
    expect(await checkImage(animated)).toEqual(refused("animated"));
  });
});

describe("WebP", () => {
  test("the three kinds", async () => {
    const lossy = [0, 0, 0, 0x9d, 0x01, 0x2a, ...le(1600, 2), ...le(1200, 2)];
    expect(await checkImage(webp("VP8 ", lossy))).toEqual(
      ok("webp", 1600, 1200, false),
    );
    const bits = 1599 | (1199 << 14);
    expect(await checkImage(webp("VP8L", [0x2f, ...le(bits, 4)]))).toEqual(
      ok("webp", 1600, 1200, true),
    );
    const large = [0x10, 0, 0, 0, ...le(69_999, 3), ...le(99, 3)];
    expect(await checkImage(webp("VP8X", large))).toEqual(
      ok("webp", 70_000, 100, true),
    );
  });

  test("an animated WebP is refused", async () => {
    const animated = webp("VP8X", [0x02, 0, 0, 0, ...le(99, 3), ...le(99, 3)]);
    expect(await checkImage(animated)).toEqual(refused("animated"));
  });
});

describe("other files", () => {
  test("an empty file", async () => {
    expect(await checkImage(file())).toEqual(refused("empty"));
  });

  test("a PDF, a video and a tiny file, whatever their name", async () => {
    const pdf = file(...text("%PDF-1.7 and more text"));
    const video = file(0, 0, 0, 24, ...text("ftypisom"), ...fill(20));
    for (const other of [pdf, video, file(0xff, 0xd8)]) {
      expect(await checkImage(other)).toEqual(refused("wrong-type"));
    }
  });

  test("a file that can no longer be read", async () => {
    const gone = file(...fill(50, 1));
    gone.slice = () => {
      throw new DOMException("gone", "NotReadableError");
    };
    expect(await checkImage(gone)).toEqual(refused("unreadable"));
  });
});
