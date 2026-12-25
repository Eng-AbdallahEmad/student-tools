import { splitExtension } from "../../components/split-file-name";
import { splitLetters } from "../../site/split-letters";

export interface ZipEntry {
  name: string;
  blob: Blob;
}

const bytesIn = (text: string) => new TextEncoder().encode(text).length;

/**
 * Android and Linux allow 255 bytes in a name, and an Arabic letter takes two.
 * A longer name loses letters before its last words, which tell versions apart.
 */
function fitName(stem: string, ending: string): string {
  const letters = splitLetters(stem);
  while (letters.length > 1 && bytesIn(letters.join("") + ending) > 240) {
    letters.splice(Math.max(0, letters.length - 30), 1);
  }
  return letters.join("") + ending;
}

/**
 * Names that every system can unpack, in the same order. Two equal names would
 * overwrite each other, so the second one gets "(2)". Windows and iPhones also
 * see "A.jpg" and "a.jpg" as equal, and Arabic letters written in two ways.
 */
export function zipNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const safe =
      name
        .normalize("NFC")
        // Not allowed in Windows names, or able to point outside the folder.
        .replace(/[\p{Cc}\\/:*?"<>|]/gu, "_")
        .replace(/^[. ]+|[. ]+$/g, "") || "image";
    const { stem, extension } = splitExtension(safe);
    const dotted = extension === null ? "" : `.${extension}`;
    for (let count = 1; ; count += 1) {
      const result = fitName(
        stem,
        count === 1 ? dotted : ` (${count})${dotted}`,
      );
      const key = result.toLowerCase();
      if (!used.has(key)) {
        used.add(key);
        return result;
      }
    }
  });
}

/** Only a page with several images needs it, so only that page loads it. */
const load = () => import("client-zip");

/**
 * Loads it while the images are worked on, so a connection that is lost after
 * that does not matter. If it fails here, makeZip tries again and reports it.
 */
export const loadZip = () => void load().catch(() => {});

/**
 * One ZIP with all files. Images are already compressed, so the ZIP only holds
 * them together. It fails when a file can no longer be read.
 */
export async function makeZip(entries: ZipEntry[]): Promise<Blob> {
  const names = zipNames(entries.map(({ name }) => name));
  const now = new Date();
  const { downloadZip } = await load();
  return downloadZip(
    entries.map(({ blob }, index) => ({
      name: names[index],
      input: blob,
      lastModified: now,
    })),
  ).blob();
}
