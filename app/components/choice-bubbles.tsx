import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";

export interface Choice {
  value: string;
  label: ReactNode;
}

/**
 * Radio buttons drawn as answer bubbles. A chosen bubble is filled in pencil.
 * Up to four stand in one row, and in two rows when the text is large. Six fit
 * when their names are as short as "4:3".
 */
export function ChoiceBubbles({
  name,
  choices,
  value: chosen,
  dense,
  onChange,
}: {
  name: string;
  choices: readonly Choice[];
  value: string;
  dense?: boolean;
  onChange: (value: string) => void;
}) {
  const group = useRef<HTMLDivElement>(null);

  // The bubbles work before the scripts load. Keep a choice made that early.
  const keepEarlyChoice = useEffectEvent(() => {
    const early = group.current?.querySelector<HTMLInputElement>(":checked");
    if (early && early.value !== chosen) onChange(early.value);
  });
  useEffect(() => keepEarlyChoice(), []);

  return (
    <div
      ref={group}
      className={`grid desk:max-w-160 ${dense ? "grid-cols-[repeat(auto-fit,minmax(3rem,1fr))] pb-1" : "grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] px-1 py-2 desk:px-7 desk:py-3.5"}`}
    >
      {choices.map(({ value, label }) => (
        <label
          key={value}
          className="group grid cursor-pointer content-start justify-items-center gap-1.5 px-0.5 py-1.5 text-center text-small has-checked:font-bold desk:text-body"
        >
          <input
            type="radio"
            name={name}
            value={value}
            checked={value === chosen}
            onChange={() => onChange(value)}
            className="size-7 forced-colors:appearance-auto cursor-pointer appearance-none rounded-full border-2 border-line bg-ground transition-colors group-hover:bg-erased checked:border-pencil checked:bg-pencil group-hover:checked:bg-pencil desk:size-8.5"
          />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}
