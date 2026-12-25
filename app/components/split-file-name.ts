const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

const split = (text: string) =>
  Array.from(graphemes.segment(text), ({ segment }) => segment);

/** "report.final.pdf" gives "report.final" and "pdf". */
export function splitExtension(fileName: string): {
  stem: string;
  extension: string | null;
} {
  const match = /^(.+)\.([a-z0-9]{1,5})$/i.exec(fileName);
  return match
    ? { stem: match[1], extension: match[2] }
    : { stem: fileName, extension: null };
}

/**
 * Shortens a long name by dropping whole words from the middle, because the
 * start says what the file is and the end says which version.
 */
export function shortenStem(stem: string, max: number): string {
  if (split(stem).length <= max) return stem;

  const words = stem.match(/[^_\- ]+[_\- ]*|^[_\- ]+/g) ?? [stem];
  const size = (word: string) => split(word).length;
  const start: string[] = [];
  const end: string[] = [];
  let length = 1;
  let cut = false;

  while (
    words.length > 0 &&
    length + size(words[words.length - 1]) <= max * 0.4
  ) {
    const word = words.pop() ?? "";
    length += size(word);
    end.unshift(word);
  }
  if (end.length === 0) {
    const last = split(words.pop() ?? "");
    const tail = last.splice(-Math.floor(max * 0.3));
    length += tail.length;
    end.push(tail.join(""));
    words.push(last.join(""));
    cut = true;
  }
  while (words.length > 0 && length + size(words[0]) <= max) {
    const word = words.shift() ?? "";
    length += size(word);
    start.push(word);
  }

  // One endless word has to be cut somewhere, but it keeps its end too.
  if (start.length === 0) {
    start.push(
      split(words[0])
        .slice(0, max - length)
        .join(""),
    );
  }
  return `${start.join("")}…${cut ? "" : " "}${end.join("")}`;
}

const arabicLetter = /[\p{Script=Arabic}\p{M}]/u;

/**
 * Two parts of a name that has one line. The browser cuts the start when there
 * is no room, and the end always stays, because it tells versions apart.
 */
export function splitForLine(stem: string): { start: string; end: string } {
  const longestEnd = 12;
  if (split(stem).length <= longestEnd) return { start: stem, end: "" };

  const words = stem.match(/[^_\- ]+[_\- ]*|^[_\- ]+/g) ?? [stem];
  let end = "";
  while (
    words.length > 1 &&
    split(words[words.length - 1] + end).length <= longestEnd
  ) {
    end = words.pop() + end;
  }
  if (end) return { start: words.join(""), end };

  // The last word is too long, so the cut is inside it. The invisible joiner
  // keeps the shapes of Arabic letters that were connected there.
  const all = split(stem);
  end = all.splice(-8).join("");
  const start = all.join("");
  return arabicLetter.test(start.slice(-1)) && arabicLetter.test(end[0])
    ? { start: `${start}\u200d`, end: `\u200d${end}` }
    : { start, end };
}

/**
 * Splits a name into runs. A short Latin or digit run must not wrap inside:
 * in a mixed name, a break there changes the order the reader sees. A date or a
 * range also needs its own direction, or "14-12-2026" reads as "2026-12-14".
 */
export function nameRuns(
  name: string,
): { text: string; keep: boolean; ltr: boolean }[] {
  const runs =
    name.match(/[A-Za-z0-9]+(?:[_-]+[A-Za-z0-9]+)*|[^A-Za-z0-9]+/g) ?? [];
  return runs.map((text) => ({
    text,
    keep: /^[A-Za-z0-9]/.test(text) && text.length <= 18,
    ltr: /^\d+(?:[_-]+\d+)+$/.test(text),
  }));
}
