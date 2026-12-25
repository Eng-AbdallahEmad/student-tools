import { useId, type ReactNode } from "react";

import { Icon, type IconName } from "./icon";

const bar =
  "flex w-full items-start gap-2.5 px-3.5 py-1.5 font-bold desk:px-7 desk:py-2 desk:text-lead";
const body =
  "grid gap-3 px-3.5 pt-3 pb-4 *:min-w-0 desk:gap-4.5 desk:px-7 desk:pt-5.5 desk:pb-6.5";

/** The square number of a step. Bubbles are for answers and quantities. */
export function StepNumber({ children }: { children: number }) {
  return (
    <span className="figure grid size-7 shrink-0 place-items-center bg-action text-body leading-none text-on-action">
      {children}
    </span>
  );
}

/**
 * One question of the sheet. The number is the order in which the student fills
 * it in, so use it only for real steps, and leave it out when there is one.
 */
export function NumberedSection({
  number,
  title,
  children,
}: {
  number?: number;
  title: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-t-2 border-line">
      <h2 id={id} tabIndex={-1} className={`${bar} bg-tint`}>
        {number !== undefined && <StepNumber>{number}</StepNumber>}
        {title}
      </h2>
      <div className={body}>{children}</div>
    </section>
  );
}

/** The same question, when the answer is one choice from a group. */
export function NumberedChoices({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="min-w-0 border-t-2 border-line">
      <legend className={`${bar} bg-tint`}>
        <StepNumber>{number}</StepNumber>
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

export type Tone = "working" | "success" | "warning" | "danger";

// inset: cancels the empty space inside the icon, so it starts on the edge.
const tones: Record<
  Tone,
  { icon: IconName | null; inset?: string; bar: string; edge: string }
> = {
  working: { icon: null, bar: "bg-tint", edge: "border-line" },
  success: {
    icon: "check",
    inset: "-ms-1",
    bar: "bg-tint",
    edge: "border-line",
  },
  warning: {
    icon: "warning",
    inset: "-ms-0.5",
    bar: "bg-warning-tint text-warning",
    edge: "border-warning",
  },
  danger: {
    icon: "warning",
    inset: "-ms-0.5",
    bar: "bg-danger text-ground",
    edge: "border-danger",
  },
};

/**
 * What happened to the file: a colored status bar with its content below.
 * Danger is announced at once, the others politely.
 */
export function StatusSection({
  tone,
  title,
  children,
}: {
  tone: Tone;
  title: string;
  children: ReactNode;
}) {
  const id = useId();
  const look = tones[tone];
  return (
    <section
      aria-labelledby={id}
      className={`border-t-2 ${look.edge} desk:first:border-t-0`}
    >
      {/* Around the heading, not in it: a heading gets no name from a live
          region, and the keyboard focus lands on it. */}
      <div role={tone === "danger" ? "alert" : "status"}>
        <h2 id={id} tabIndex={-1} className={`${bar} ${look.bar}`}>
          {look.icon && (
            <span className={`mt-0.5 desk:mt-1 ${look.inset}`}>
              <Icon name={look.icon} />
            </span>
          )}
          {title}
        </h2>
      </div>
      <div className={body}>{children}</div>
    </section>
  );
}
