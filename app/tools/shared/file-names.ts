import { splitExtension } from "../../components/split-file-name";
import type { ImageType } from "./image-info";

/** Some apps save an Arabic name as "%D9%88%D8%A7…". Shows the real letters. */
export function readableName(name: string): string {
  if (!/%[0-9a-f]{2}/i.test(name)) return name;
  try {
    const decoded = decodeURIComponent(name);
    // A name must not gain folders, line breaks or invisible direction marks.
    return /[/\\\p{Cc}\p{Cf}]/u.test(decoded) ? name : decoded;
  } catch {
    return name; // A real percent sign, as in "50%25 done%.jpg".
  }
}

const sameType: Record<ImageType, RegExp> = {
  jpg: /^jpe?g$/i,
  png: /^png$/i,
  webp: /^webp$/i,
};

const extensionFor = (extension: string | null, type: ImageType) =>
  extension !== null && sameType[type].test(extension) ? extension : type;

/** True when a file name already ends like the real type of the file. */
export function isNamedLike(name: string, type: ImageType): boolean {
  const { extension } = splitExtension(name);
  return extension !== null && sameType[type].test(extension);
}

/**
 * "photo.png" becomes "photo-compressed.jpg". The word says what is different,
 * so the copy and the original are not mixed up later.
 */
export function editedName(
  original: string,
  type: ImageType,
  word?: string,
): string {
  const { stem, extension } = splitExtension(readableName(original));
  const end = word === undefined ? "" : `-${word}`;
  return `${stem}${end}.${extensionFor(extension, type)}`;
}

export const compressedName = (original: string, type: ImageType) =>
  editedName(original, type, "compressed");
