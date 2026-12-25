/** The image types that the tools read. Their names are also their extensions. */
export type ImageType = "jpg" | "png" | "webp";

export const mimeTypes: Record<ImageType, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export interface ImageInfo {
  type: ImageType;
  /** As stored in the file, before EXIF rotation. */
  width: number;
  height: number;
  /** False only when the file cannot have transparent parts. */
  mayBeTransparent: boolean;
}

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

/** Walks over the segments of a JPG until the one with the dimensions. */
async function readJpg(reader: Reader): Promise<FileCheck> {
  let next = 2;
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
      return found("jpg", frame.getUint16(2), frame.getUint16(0), false);
    }
    // The image data starts, and there were no dimensions before it.
    if (marker === 0xda || marker === 0xd9) return refuse("damaged");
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
export async function checkImage(file: Blob): Promise<FileCheck> {
  if (file.size === 0) return refuse("empty");
  try {
    const reader = new Reader(file);
    const start = await reader.read(0, Math.min(12, file.size));
    if (!start || start.byteLength < 12) return refuse("wrong-type");
    if (start.getUint32(0) >>> 8 === 0xffd8ff) return await readJpg(reader);
    if (ascii(start, 0, 8) === "\x89PNG\r\n\x1a\n") return await readPng(reader);
    if (ascii(start, 0, 4) === "RIFF" && ascii(start, 8, 4) === "WEBP") {
      return await readWebp(reader);
    }
    return refuse("wrong-type");
  } catch {
    // The file was moved, deleted or changed after it was chosen.
    return refuse("unreadable");
  }
}
