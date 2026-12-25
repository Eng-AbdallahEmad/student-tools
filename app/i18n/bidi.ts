/**
 * Keeps "4×6" or "1-3, 7" in left-to-right order inside an Arabic string.
 * Does the job of <bdi> with invisible characters, so it also works in <title>
 * and meta tags. In components, prefer <bdi>.
 */
export function ltr(text: string): string {
  return `\u2066${text}\u2069`;
}
