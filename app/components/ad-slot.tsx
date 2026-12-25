import type { Messages } from "../i18n/ar";

// Adverts are sold in fixed pixels, so these do not grow with the text size.
const sizes = {
  box: "h-[250px] w-[300px] desk:h-[90px] desk:w-[728px]",
  banner: "h-[100px] w-[300px] desk:h-[90px] desk:w-[728px]",
};

const enabled = import.meta.env.VITE_ADS_ENABLED === "true";
const placeholder =
  import.meta.env.DEV || import.meta.env.VITE_AD_PLACEHOLDERS === "true";

/**
 * The only place for an advert: at most two on a page, below the tool, never on
 * waiting, error, legal or empty pages. It always reserves its height, so an
 * advert that loads late moves nothing. The visible label is enough: two
 * landmarks with one name would only repeat it to screen readers. Batch 10 puts the real advert inside.
 */
export function AdSlot({
  size,
  label,
}: {
  size: keyof typeof sizes;
  label: Messages["ad"];
}) {
  if (!enabled && !placeholder) return null;
  return (
    <div
      data-ad-slot={size}
      className="grid grid-cols-[minmax(0,1fr)] justify-items-start gap-1"
    >
      <span className="text-note text-ink-quiet">{label}</span>
      <div
        className={`max-w-full ${sizes[size]} ${enabled ? "" : "border-2 border-dashed border-ink-quiet"}`}
      />
    </div>
  );
}
