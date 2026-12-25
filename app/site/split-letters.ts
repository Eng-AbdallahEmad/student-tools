// Firefox got Intl.Segmenter in version 125, and this file loads with every tool
// page. Without it, only an emoji of several parts can be cut in the middle.
const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** The letters of a text as people see them: "é" and "👩‍🎓" are one each. */
export const splitLetters = (text: string): string[] =>
  segmenter
    ? Array.from(segmenter.segment(text), ({ segment }) => segment)
    : Array.from(text);
