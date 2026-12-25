import type { ReactNode } from "react";

export interface Choice {
  value: string;
  label: ReactNode;
}

/**
 * Radio buttons drawn as answer bubbles. A chosen bubble is filled in pencil.
 * Up to four stand in one row, and in two rows when the text is large.
 */
export function ChoiceBubbles({
  name,
  choices,
  defaultValue,
  onChange,
}: {
  name: string;
  choices: readonly Choice[];
  defaultValue: string;
  onChange?: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] px-1 py-2 desk:max-w-160 desk:px-7 desk:py-3.5">
      {choices.map(({ value, label }) => (
        <label
          key={value}
          className="group grid cursor-pointer content-start justify-items-center gap-1.5 px-0.5 py-1.5 text-center text-small has-checked:font-bold desk:text-body"
        >
          <input
            type="radio"
            name={name}
            value={value}
            defaultChecked={value === defaultValue}
            onChange={() => onChange?.(value)}
            className="size-7 forced-colors:appearance-auto cursor-pointer appearance-none rounded-full border-2 border-line bg-ground transition-colors group-hover:bg-erased checked:border-pencil checked:bg-pencil group-hover:checked:bg-pencil desk:size-8.5"
          />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}
