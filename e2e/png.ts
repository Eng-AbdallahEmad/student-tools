import { crc32, deflateSync } from "node:zlib";

type Color = [number, number, number, number];

/** A PNG with one color for each half of each row. Packed badly, on purpose. */
function pngOf(
  width: number,
  height: number,
  halves: (y: number) => [Color, Color],
): Buffer<ArrayBuffer> {
  const chunk = (name: string, body: Buffer) => {
    const data = Buffer.concat([Buffer.from(name, "latin1"), body]);
    const size = Buffer.alloc(4);
    size.writeUInt32BE(body.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc32(data));
    return Buffer.concat([size, data, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6], 8);
  // Each row starts with its filter.
  const rows = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const start = y * (width * 4 + 1) + 1;
    const [first, second] = halves(y);
    rows.fill(Buffer.from(first), start, start + width * 2);
    rows.fill(Buffer.from(second), start + width * 2, start + width * 4);
  }
  return Buffer.concat([
    Buffer.from("\x89PNG\r\n\x1a\n", "latin1"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 0 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** The right half is transparent. Saving it again makes it smaller. */
export const transparentPng = (width: number, height: number) =>
  pngOf(width, height, () => [
    [20, 90, 60, 255],
    [0, 0, 0, 0],
  ]);

export const red: Color = [200, 30, 30, 255];
export const green: Color = [30, 160, 60, 255];
export const blue: Color = [30, 60, 200, 255];
export const yellow: Color = [230, 200, 40, 255];

/** Red and green above, blue and yellow below, so every turn is different. */
export const quartersPng = (width: number, height: number) =>
  pngOf(width, height, (y) => (y < height / 2 ? [red, green] : [blue, yellow]));
