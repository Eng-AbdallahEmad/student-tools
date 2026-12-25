// The smaller meaning of KB and MB (see format-bytes.ts), so a result under the
// target is accepted by portals that count 1000 and by those that count 1024.
export const targetSizes = [200_000, 500_000, 1_000_000];

/** What the compression aims for. The result has to be under `bytes`. */
export type Goal =
  { by: "size"; bytes: number } | { by: "quality"; percent: number };

/** The student's answer to question 1, as it stands in the form. */
export interface SizeAnswer {
  /** One of the target sizes, or "other". */
  choice: number | "other";
  /** How "other" is answered. */
  otherBy: Goal["by"];
  /** Typed text, which can be empty or wrong. */
  kilobytes: string;
  percent: number;
}

export const firstAnswer: SizeAnswer = {
  choice: 500_000,
  otherBy: "size",
  kilobytes: "",
  percent: 80,
};

export const kilobyteRange = { min: 10, max: 50_000 };
export const percentRange = { min: 30, max: 95, step: 5 };

/** Reads "300", "٣٠٠", "۳۰۰" and "1,500". Null when it is not a whole number. */
export function parseKilobytes(text: string): number | null {
  const latin = text
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
      String(digit.charCodeAt(0) & 0xf),
    )
    .replace(/[\s,\u066c\u200e\u200f\u2066-\u2069]/g, "");
  if (!/^\d{1,9}$/.test(latin)) return null;
  const value = Number(latin);
  return value >= kilobyteRange.min && value <= kilobyteRange.max
    ? value
    : null;
}

/** Null while "other size" has no usable number yet. */
export function goalOf(answer: SizeAnswer): Goal | null {
  if (answer.choice !== "other") return { by: "size", bytes: answer.choice };
  if (answer.otherBy === "quality") {
    return { by: "quality", percent: answer.percent };
  }
  const kilobytes = parseKilobytes(answer.kilobytes);
  return kilobytes === null ? null : { by: "size", bytes: kilobytes * 1000 };
}
