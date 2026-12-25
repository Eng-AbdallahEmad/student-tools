type Kind = "filled" | "over" | "erased" | "excess";

// High-contrast mode removes our fills, so filled bubbles name system colors.
const solid = "forced-colors:forced-color-adjust-none";

const looks: Record<Kind, string> = {
  filled: `bg-pencil ${solid} forced-colors:bg-[CanvasText]`,
  over: `bg-warning-mark ${solid} forced-colors:bg-[Highlight]`,
  erased: "border border-erased forced-colors:border-[GrayText]",
  excess: `bg-danger ${solid} forced-colors:bg-[Highlight]`,
};

function bubbles(kind: Kind, count: number, erasing = false) {
  return Array.from({ length: count }, (_, index) => (
    <span
      key={`${kind}${index}`}
      className={`aspect-square rounded-full ${looks[kind]} ${erasing ? "erasing" : ""}`}
      style={erasing ? { animationDelay: `${index * 5}ms` } : undefined}
    />
  ));
}

/**
 * One hundred bubbles, one percent each. Use it only for a real quantity.
 * Decorative for screen readers, so always say the same thing in text.
 *
 * filled: what is there. over: above the wanted size. excess: above the limit,
 * drawn after a red line. The rest of the hundred is erased.
 */
export function QuantityGrid({
  filled,
  over = 0,
  excess = 0,
  erasing = false,
}: {
  filled: number;
  over?: number;
  excess?: number;
  /** Rubs out the erased bubbles once, when a result appears. */
  erasing?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-20 gap-x-0.75 gap-y-1 desk:grid-cols-25 desk:gap-x-2 desk:gap-y-1.75"
    >
      {bubbles("filled", filled)}
      {bubbles("over", over)}
      {bubbles("erased", Math.max(0, 100 - filled - over), erasing)}
      {excess > 0 && (
        <span className="col-span-full my-1 border-t-3 border-danger" />
      )}
      {bubbles("excess", excess)}
    </div>
  );
}
