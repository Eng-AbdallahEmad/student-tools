/** The image types that the tools read. Their names are also their extensions. */
export type ImageType = "jpg" | "png" | "webp";

export const mimeTypes: Record<ImageType, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export interface ImageInfo {
  /** What is in the file, or the closest type for a photo that is HEIC. */
  type: ImageType;
  /** As stored in the file, before EXIF rotation. */
  width: number;
  height: number;
  /** False only when the file cannot have transparent parts. */
  mayBeTransparent: boolean;
  /** True when EXIF turns the image on its side. */
  turned?: true;
  /** Only for HEIC photos, which only some tools open. */
  heic?: {
    /** The colors are Display P3, as in most iPhone photos. */
    wideColor: boolean;
  };
}

/** The dimensions as people see them. */
export const shownSize = ({ width, height, turned }: ImageInfo) =>
  turned ? { width: height, height: width } : { width, height };

export type FileProblem =
  "empty" | "wrong-type" | "animated" | "damaged" | "unreadable";

export type FileCheck =
  { ok: true; info: ImageInfo } | { ok: false; problem: FileProblem };

const refuse = (problem: FileProblem): FileCheck => ({ ok: false, problem });

/** Reads small pieces of the file, so a huge file never fills the memory. */
class Reader {
  private start = 0;
  private piece = new DataView(new ArrayBuffer(0));
  private readonly file: Blob;

  constructor(file: Blob) {
    this.file = file;
  }

  /** Null when the file ends before that. */
  async read(offset: number, length: number): Promise<DataView | null> {
    if (offset + length > this.file.size) return null;
    const inPiece =
      offset >= this.start &&
      offset + length <= this.start + this.piece.byteLength;
    if (!inPiece) {
      const end = Math.max(offset + length, offset + 4096);
      this.start = offset;
      this.piece = new DataView(
        await this.file.slice(offset, end).arrayBuffer(),
      );
    }
    return new DataView(this.piece.buffer, offset - this.start, length);
  }
}

const ascii = (view: DataView, offset: number, length: number) =>
  String.fromCharCode(
    ...new Uint8Array(view.buffer, view.byteOffset + offset, length),
  );

/** More stray bytes than this are damage, not filling. */
const mostStrayBytes = 65_536;

/**
 * Some programs leave stray bytes between two segments. Browsers skip them, so
 * this does too. Null when no segment follows.
 */
async function nextSegment(
  reader: Reader,
  offset: number,
): Promise<number | null> {
  for (let at = offset; at <= offset + mostStrayBytes; at += 1) {
    const pair = await reader.read(at, 2);
    if (!pair) return null;
    const isMarker = ![0, 0xff].includes(pair.getUint8(1));
    if (pair.getUint8(0) === 0xff && isMarker) return at;
  }
  return null;
}

/**
 * Reads one number from the EXIF block: does it turn the image on its side?
 * Phones save a portrait photo as a landscape one with this mark.
 */
async function isTurned(reader: Reader, segment: number): Promise<boolean> {
  const start = await reader.read(segment + 4, 14);
  if (!start || ascii(start, 0, 6) !== "Exif\0\0") return false;
  const tiff = segment + 10;
  const little = ascii(start, 6, 2) === "II";
  const list = tiff + start.getUint32(10, little);
  const count = (await reader.read(list, 2))?.getUint16(0, little) ?? 0;
  for (let index = 0; index < Math.min(count, 200); index += 1) {
    const entry = await reader.read(list + 2 + index * 12, 12);
    if (!entry) return false;
    if (entry.getUint16(0, little) === 0x0112) {
      const orientation = entry.getUint16(8, little);
      return orientation >= 5 && orientation <= 8;
    }
  }
  return false;
}

/** Walks over the segments of a JPG until the one with the dimensions. */
async function readJpg(reader: Reader): Promise<FileCheck> {
  let next = 2;
  let turned = false;
  for (;;) {
    const offset = await nextSegment(reader, next);
    const head = offset === null ? null : await reader.read(offset, 4);
    if (offset === null || !head) return refuse("damaged");
    const marker = head.getUint8(1);
    // Every SOF marker, but not DHT (c4), JPG (c8) and DAC (cc).
    const isFrame =
      marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) {
      const frame = await reader.read(offset + 5, 4);
      if (!frame) return refuse("damaged");
      const check = found("jpg", frame.getUint16(2), frame.getUint16(0), false);
      return turned && check.ok
        ? { ok: true, info: { ...check.info, turned } }
        : check;
    }
    // The image data starts, and there were no dimensions before it.
    if (marker === 0xda || marker === 0xd9) return refuse("damaged");
    if (marker === 0xe1) turned ||= await isTurned(reader, offset);
    next = offset + 2 + head.getUint16(2);
  }
}

async function readPng(reader: Reader): Promise<FileCheck> {
  const header = await reader.read(16, 10);
  if (!header) return refuse("damaged");
  const colorType = header.getUint8(9);
  let mayBeTransparent = colorType === 4 || colorType === 6;

  // Transparency of other color types, and animation, are in early chunks.
  let offset = 33;
  for (;;) {
    const chunk = await reader.read(offset, 8);
    if (!chunk) return refuse("damaged");
    const name = ascii(chunk, 4, 4);
    if (name === "acTL") return refuse("animated");
    if (name === "tRNS") mayBeTransparent = true;
    if (name === "IDAT") break;
    offset += 12 + chunk.getUint32(0);
  }
  return found(
    "png",
    header.getUint32(0),
    header.getUint32(4),
    mayBeTransparent,
  );
}

async function readWebp(reader: Reader): Promise<FileCheck> {
  const view = await reader.read(12, 18);
  if (!view) return refuse("damaged");
  const uint24 = (offset: number) =>
    view.getUint16(offset, true) | (view.getUint8(offset + 2) << 16);

  switch (ascii(view, 0, 4)) {
    case "VP8 ":
      return found(
        "webp",
        view.getUint16(14, true) & 0x3fff,
        view.getUint16(16, true) & 0x3fff,
        false,
      );
    case "VP8L": {
      const bits = view.getUint32(9, true);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >>> 14) & 0x3fff) + 1;
      return found("webp", width, height, true);
    }
    case "VP8X": {
      const flags = view.getUint8(8);
      if (flags & 0x02) return refuse("animated");
      const mayBeTransparent = (flags & 0x10) !== 0;
      return found("webp", uint24(12) + 1, uint24(15) + 1, mayBeTransparent);
    }
    default:
      return refuse("damaged");
  }
}

/** The boxes of a HEIC file, one after another, without going into them. */
function* boxesIn(view: DataView, start: number, end: number) {
  let offset = start;
  while (offset + 8 <= end) {
    const size = view.getUint32(offset) || end - offset;
    if (size < 8 || offset + size > end) return;
    yield {
      name: ascii(view, offset + 4, 4),
      start: offset + 8,
      end: offset + size,
    };
    offset += size;
  }
}

/**
 * A HEIC file lists the properties of all its images together: the photo, its
 * tiles and a small preview. The photo has the largest dimensions.
 */
async function readHeic(reader: Reader): Promise<FileCheck> {
  let offset = 0;
  for (let count = 0; count < 20; count += 1) {
    const head = await reader.read(offset, 8);
    if (!head) return refuse("damaged");
    const size = head.getUint32(0);
    if (ascii(head, 4, 4) !== "meta") {
      if (size < 8) return refuse("damaged");
      offset += size;
      continue;
    }
    // Real files need a few kilobytes here.
    const meta = size <= 4_000_000 ? await reader.read(offset, size) : null;
    if (!meta) return refuse("damaged");

    const inside = (name: string, start: number, end: number) =>
      [...boxesIn(meta, start, end)].filter((box) => box.name === name);
    const properties = inside("iprp", 12, size)
      .flatMap(({ start, end }) => inside("ipco", start, end))
      .flatMap(({ start, end }) => [...boxesIn(meta, start, end)]);

    let photo = { width: 0, height: 0 };
    let turned = false;
    let wideColor = false;
    for (const { name, start, end } of properties) {
      if (name === "ispe" && end - start >= 12) {
        const width = meta.getUint32(start + 4);
        const height = meta.getUint32(start + 8);
        if (width * height > photo.width * photo.height) {
          photo = { width, height };
        }
      } else if (name === "irot" && end > start) {
        turned = meta.getUint8(start) % 2 === 1;
      } else if (name === "colr" && end - start >= 6) {
        const profile = ascii(meta, start, Math.min(end - start, 4096));
        wideColor ||= profile.startsWith("nclx")
          ? meta.getUint16(start + 4) === 12
          : profile.replaceAll("\0", "").includes("Display P3");
      }
    }
    const check = found("jpg", photo.width, photo.height, false);
    return check.ok
      ? {
          ok: true,
          info: {
            ...check.info,
            ...(turned ? { turned } : {}),
            heic: { wideColor },
          },
        }
      : check;
  }
  return refuse("damaged");
}

/** The names that phones and programs give to HEIC photos. */
const heicBrands = ["heic", "heix", "heim", "heis"];

async function isHeic(reader: Reader, start: DataView): Promise<boolean> {
  if (ascii(start, 4, 4) !== "ftyp") return false;
  const size = Math.min(start.getUint32(0), 256);
  const box = await reader.read(0, size);
  if (!box) return false;
  for (let offset = 8; offset + 4 <= size; offset += 4) {
    if (heicBrands.includes(ascii(box, offset, 4))) return true;
  }
  return false;
}

function found(
  type: ImageType,
  width: number,
  height: number,
  mayBeTransparent: boolean,
): FileCheck {
  if (width === 0 || height === 0) return refuse("damaged");
  return { ok: true, info: { type, width, height, mayBeTransparent } };
}

/**
 * Finds the real type and dimensions from the first bytes. The name and the
 * type that the phone reports can both be wrong, and a dropped file can be
 * anything. The image itself is not opened, so this is safe for any size.
 */
export const checkImage = (file: Blob): Promise<FileCheck> =>
  check(file, false);

/** The same, for tools that also open HEIC photos. */
export const checkPhoto = (file: Blob): Promise<FileCheck> => check(file, true);

async function check(file: Blob, heic: boolean): Promise<FileCheck> {
  if (file.size === 0) return refuse("empty");
  try {
    const reader = new Reader(file);
    const start = await reader.read(0, Math.min(12, file.size));
    if (!start || start.byteLength < 12) return refuse("wrong-type");
    if (start.getUint32(0) >>> 8 === 0xffd8ff) return await readJpg(reader);
    if (ascii(start, 0, 8) === "\x89PNG\r\n\x1a\n")
      return await readPng(reader);
    if (ascii(start, 0, 4) === "RIFF" && ascii(start, 8, 4) === "WEBP") {
      return await readWebp(reader);
    }
    if (heic && (await isHeic(reader, start))) return await readHeic(reader);
    return refuse("wrong-type");
  } catch {
    // The file was moved, deleted or changed after it was chosen.
    return refuse("unreadable");
  }
}
