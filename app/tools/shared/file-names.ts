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

/** "photo.png" becomes "photo-compressed.jpg", so it is not mixed up later. */
export function compressedName(original: string, type: ImageType): string {
  const { stem, extension } = splitExtension(readableName(original));
  const keep = extension !== null && sameType[type].test(extension);
  return `${stem}-compressed.${keep ? extension : type}`;
}
