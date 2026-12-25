// One rule for every image tool: a finished result is never lost. A step that
// leaves a result carries it along, and every page after that has one button
// that leads back to it, whether the next goal succeeds, fails or is cancelled.
// e2e/results-kept.spec.ts runs this rule for all tools.

/** A finished result, with those that the student had before it. */
export interface Remembered<Result> {
  /** The latest one first. */
  earlier?: Result[];
}

/** What to carry when the student leaves a result to try another goal. */
export function remember<Result extends Remembered<Result>>(
  result: Result,
  /** False when the original was the best version, so nothing can be lost. */
  hasFile: boolean,
): Result[] {
  const { earlier = [] } = result;
  return hasFile || earlier.length === 0
    ? [{ ...result, earlier: undefined }, ...earlier]
    : earlier;
}

/**
 * The result that the button leads to. When the student is on a result with a
 * file, that one goes to the end of the line, so the same button finds it again.
 */
export function goBack<Result extends Remembered<Result>>(
  earlier: Result[] = [],
  from?: Result,
): Result | null {
  const [latest, ...others] = earlier;
  if (!latest) return null;
  return {
    ...latest,
    earlier: from ? [...others, { ...from, earlier: undefined }] : others,
  };
}
