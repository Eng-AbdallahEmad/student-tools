export type Ranges =
  | { ok: true; pages: number[] }
  /** The part that is wrong, as it was typed. Empty when nothing was typed. */
  | { ok: false; part: string; reason: "empty" | "unclear" | "outside" };

const latinDigits = (text: string) =>
  text.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
    String(digit.charCodeAt(0) & 0xf),
  );

/**
 * Reads page numbers such as "1-3, 7", with Arabic or Latin digits and commas.
 * "5-" means up to the last page, and "7-5" means backwards. The pages come in
 * the order in which they are typed, and each of them once.
 */
export function parseRanges(text: string, count: number): Ranges {
  const parts = latinDigits(text)
    .replace(/[\u200e\u200f\u2066-\u2069]/g, "")
    .replace(/[\u2010-\u2015\u2212\u0640]/g, "-")
    .split(/[,،;؛\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return { ok: false, part: "", reason: "empty" };

  const pages = new Set<number>();
  for (const part of parts) {
    // "1 3 7" is a list too, but "1 - 3" is one range.
    for (const piece of part.replace(/\s*-\s*/g, "-").split(/\s+/)) {
      const match = /^(\d{1,6})(?:(-)(\d{1,6})?)?$/.exec(piece);
      if (!match) return { ok: false, part: piece, reason: "unclear" };
      const first = Number(match[1]);
      const last = match[3] ? Number(match[3]) : match[2] ? count : first;
      if ([first, last].some((page) => page < 1 || page > count)) {
        return { ok: false, part: piece, reason: "outside" };
      }
      const step = first <= last ? 1 : -1;
      for (let page = first; page !== last + step; page += step) {
        pages.add(page);
      }
    }
  }
  return { ok: true, pages: [...pages] };
}

/** The other way around: [1, 2, 3, 7] is "1-3, 7". */
export function writeRanges(pages: number[]): string {
  const runs: [number, number][] = [];
  for (const page of pages) {
    const run = runs.at(-1);
    if (run && page === run[1] + 1) run[1] = page;
    else runs.push([page, page]);
  }
  return runs
    .map(([first, last]) => (first === last ? `${first}` : `${first}-${last}`))
    .join(", ");
}
