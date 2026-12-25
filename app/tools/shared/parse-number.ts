/**
 * Reads "300", "٣٠٠", "۳۰۰" and "1,500", as students type them. Null when it is
 * not a whole number in the range.
 */
export function parseWhole(
  text: string,
  { min, max }: { min: number; max: number },
): number | null {
  const latin = text
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
      String(digit.charCodeAt(0) & 0xf),
    )
    .replace(/[\s,\u066c\u200e\u200f\u2066-\u2069]/g, "");
  if (!/^\d{1,9}$/.test(latin)) return null;
  const value = Number(latin);
  return value >= min && value <= max ? value : null;
}
