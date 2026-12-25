export interface Attempt {
  width: number;
  height: number;
  bytes: number;
}

export interface Clarity {
  /**
   * Quality that is kept while the dimensions get smaller. Only an image that
   * is still too large at the smallest dimensions goes below it. This one
   * number decides the order: "larger at lower quality" is a low value,
   * "smaller at higher quality" a high one. 0.75 stands between them and was
   * chosen by the owner of the site.
   */
  firstQuality: number;
  lowestQuality: number;
  /**
   * In pixels, for the short side. The long side would allow a chat screenshot
   * of 1080×8000 to become 216×1600, which nobody can read.
   */
  smallestShortSide: number;
}

export const normalClarity: Clarity = {
  firstQuality: 0.75,
  lowestQuality: 0.6,
  smallestShortSide: 1200,
};

/** Only after the student asks for it, with a preview before the download. */
export const lessClarity: Clarity = {
  firstQuality: 0.6,
  lowestQuality: 0.35,
  smallestShortSide: 750,
};

const highestQuality = 0.92;
const refineTries = 3;

/** The search never encodes more often than this, so progress has an end. */
export const maxTries = 3 + refineTries;

/**
 * Finds the clearest version under the target. When there is none, it returns
 * the smallest version that the clarity allows, and the caller must compare its
 * size with the target. It never enlarges an image.
 */
export async function searchUnderTarget<Result extends Attempt>({
  width,
  height,
  targetBytes,
  clarity,
  lossless,
  encode,
}: {
  width: number;
  height: number;
  targetBytes: number;
  clarity: Clarity;
  /** PNG has no quality, so only its dimensions can change. */
  lossless: boolean;
  encode: (width: number, height: number, quality: number) => Promise<Result>;
}): Promise<Result> {
  const { firstQuality, lowestQuality, smallestShortSide } = clarity;
  const isUnder = (result: Result) => result.bytes < targetBytes;
  const at = (scale: number, quality: number) =>
    encode(
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
      quality,
    );

  /** Moves from a version that fits towards one that does not. */
  async function refine(
    fits: { x: number; result: Result },
    tooLarge: { x: number; bytes: number },
    encodeAt: (x: number) => Promise<Result>,
  ): Promise<Result> {
    for (let tries = 0; tries < refineTries; tries += 1) {
      if (fits.result.bytes > targetBytes * 0.93) break;
      // File sizes grow close to a straight line on a logarithmic scale.
      const share =
        Math.log((targetBytes * 0.97) / fits.result.bytes) /
        Math.log(tooLarge.bytes / fits.result.bytes);
      const safeShare = Math.min(0.9, Math.max(0.1, share));
      const x = fits.x * (tooLarge.x / fits.x) ** safeShare;
      const result = await encodeAt(x);
      if (isUnder(result)) fits = { x, result };
      else tooLarge = { x, bytes: result.bytes };
    }
    return fits.result;
  }

  const full = await at(1, firstQuality);
  if (isUnder(full)) {
    if (lossless) return full;
    const best = await at(1, highestQuality);
    if (isUnder(best)) return best;
    return refine(
      { x: firstQuality, result: full },
      { x: highestQuality, bytes: best.bytes },
      (quality) => at(1, quality),
    );
  }

  const smallest = Math.min(1, smallestShortSide / Math.min(width, height));
  let smallestResult = full;
  if (smallest < 1) {
    smallestResult = await at(smallest, firstQuality);
    if (isUnder(smallestResult)) {
      return refine(
        { x: smallest, result: smallestResult },
        { x: 1, bytes: full.bytes },
        (scale) => at(scale, firstQuality),
      );
    }
  }
  if (lossless) {
    // Fewer pixels can take more bytes: flat colors get soft edges.
    return smallestResult.bytes < full.bytes ? smallestResult : full;
  }

  const lowest = await at(smallest, lowestQuality);
  if (!isUnder(lowest)) return lowest;
  return refine(
    { x: lowestQuality, result: lowest },
    { x: firstQuality, bytes: smallestResult.bytes },
    (quality) => at(smallest, quality),
  );
}
