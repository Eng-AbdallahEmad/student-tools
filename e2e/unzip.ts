import { crc32 } from "node:zlib";

/**
 * Reads a ZIP the way an unpacking program does: from its directory at the end.
 * It fails on anything that such a program could refuse or show wrongly.
 */
export function unzip(zip: Buffer): { name: string; data: Buffer }[] {
  const end = zip.lastIndexOf("PK\x05\x06", undefined, "latin1");
  if (end < 0) throw new Error("no directory");
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);

  return Array.from({ length: count }, () => {
    if (zip.readUInt32LE(at) !== 0x02014b50) throw new Error("no entry");
    const flags = zip.readUInt16LE(at + 8);
    const method = zip.readUInt16LE(at + 10);
    const sum = zip.readUInt32LE(at + 16);
    const size = zip.readUInt32LE(at + 24);
    const nameLength = zip.readUInt16LE(at + 28);
    const start = zip.readUInt32LE(at + 42);
    const raw = zip.subarray(at + 46, at + 46 + nameLength);
    const name = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    // Without this mark, Windows shows Arabic names as nonsense.
    if (!(flags & 0x0800)) throw new Error(`${name}: not marked as UTF-8`);
    if (method !== 0) throw new Error(`${name}: compressed twice`);

    const from =
      start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28);
    const data = zip.subarray(from, from + size);
    if (crc32(data) !== sum) throw new Error(`${name}: wrong checksum`);
    at +=
      46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    return { name, data };
  });
}
