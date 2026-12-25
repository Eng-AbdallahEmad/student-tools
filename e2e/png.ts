import { crc32, deflateSync } from "node:zlib";

/** A transparent PNG that is packed badly, so saving it again makes it smaller. */
export function transparentPng(
  width: number,
  height: number,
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
  // Each row starts with its filter. The right half stays transparent.
  const rows = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const start = y * (width * 4 + 1) + 1;
    rows.fill(Buffer.from([20, 90, 60, 255]), start, start + width * 2);
  }
  return Buffer.concat([
    Buffer.from("\x89PNG\r\n\x1a\n", "latin1"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 0 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
