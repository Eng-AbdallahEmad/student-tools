import { useId, useRef, useState, type Ref } from "react";

import { ChoiceBubbles } from "../../components/choice-bubbles";
import { NumberedChoices } from "../../components/sheet-section";
import { formatSizes } from "../../site/format-bytes";
import {
  goalOf,
  kilobyteRange,
  percentRange,
  targetSizes,
  type Goal,
  type SizeAnswer,
} from "./goal";
import type { CompressText } from "./text";

export interface AnswerProps {
  answer: SizeAnswer;
  onAnswer?: (answer: SizeAnswer) => void;
}

/** Starts the work, or asks for the number that is still missing. */
export function useStart(answer: SizeAnswer, onStart?: (goal: Goal) => void) {
  const goal = goalOf(answer);
  const [asked, setAsked] = useState(false);
  const numberRef = useRef<HTMLInputElement>(null);
  const start = () => {
    if (goal) {
      onStart?.(goal);
    } else {
      setAsked(true);
      numberRef.current?.focus();
    }
  };
  return { goal, start, numberMissing: asked && goal === null, numberRef };
}

const switchButton =
  "flex min-h-11 cursor-pointer items-center font-bold text-line underline underline-offset-6 hover:text-action-strong hover:decoration-2";

/** "Other size": a typed size, or a quality. One at a time, to stay short. */
function OtherSize({
  t,
  answer,
  onAnswer,
  numberMissing,
  numberRef,
}: {
  t: CompressText;
  /** The student tried to go on without a usable number. */
  numberMissing?: boolean;
  numberRef?: Ref<HTMLInputElement>;
} & AnswerProps) {
  const id = useId();
  const bySize = answer.otherBy === "size";
  // On the same row as the field, so the main button stays on the first screen.
  const change = (
    <button
      type="button"
      className={switchButton}
      onClick={() =>
        onAnswer?.({ ...answer, otherBy: bySize ? "quality" : "size" })
      }
    >
      {bySize ? t.useQuality : t.useSize}
    </button>
  );
  // One tree for both, so the button stays the same one and keeps the focus.
  return (
    <div className="px-3.5 pb-2.5 desk:px-7 desk:pb-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 desk:justify-start desk:gap-x-8">
        {bySize ? (
          <div className="flex flex-wrap items-center gap-x-2.5 font-bold">
            <label htmlFor={id} className="flex min-h-11 items-center">
              {t.under}
            </label>
            <span dir="ltr" className="flex items-center gap-2">
              <input
                ref={numberRef}
                id={id}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={9}
                value={answer.kilobytes}
                onChange={(event) =>
                  onAnswer?.({ ...answer, kilobytes: event.target.value })
                }
                aria-invalid={numberMissing || undefined}
                aria-describedby={numberMissing ? `${id}-note` : undefined}
                className={`h-11 w-24 rounded-full border-2 bg-ground px-3 text-center text-lead ${numberMissing ? "border-danger" : "border-line"}`}
              />
              KB
            </span>
          </div>
        ) : (
          <>
            <label
              htmlFor={id}
              className="flex min-h-11 items-center gap-1.5 font-bold"
            >
              {t.quality} <bdi dir="ltr">{answer.percent}%</bdi>
            </label>
            <input
              id={id}
              type="range"
              {...percentRange}
              value={answer.percent}
              onChange={(event) =>
                onAnswer?.({ ...answer, percent: Number(event.target.value) })
              }
              aria-valuetext={`${answer.percent}%`}
              className="h-11 min-w-28 flex-1 cursor-pointer accent-line desk:max-w-80"
            />
          </>
        )}
        {change}
      </div>
      {numberMissing && (
        <p
          id={`${id}-note`}
          role="alert"
          className="pt-1 text-note font-bold text-danger"
        >
          {t.typedRange(kilobyteRange.min, kilobyteRange.max)}
        </p>
      )}
    </div>
  );
}

/** Question 1. The page owns the answer, so it stays the same in every state. */
export function SizeQuestion({
  t,
  sizeTexts = formatSizes(targetSizes),
  ...props
}: {
  t: CompressText;
  sizeTexts?: string[];
  numberMissing?: boolean;
  numberRef?: Ref<HTMLInputElement>;
} & AnswerProps) {
  const { answer, onAnswer } = props;
  const choices = targetSizes.map((bytes, index) => ({
    value: String(bytes),
    label: (
      <>
        {t.under} <br />
        <bdi dir="ltr">{sizeTexts[index]}</bdi>
      </>
    ),
  }));
  return (
    <NumberedChoices number={1} title={t.size}>
      <ChoiceBubbles
        name="target-size"
        value={String(answer.choice)}
        onChange={(value) =>
          onAnswer?.({
            ...answer,
            choice: value === "other" ? "other" : Number(value),
          })
        }
        choices={[...choices, { value: "other", label: t.otherSize }]}
      />
      {answer.choice === "other" && <OtherSize t={t} {...props} />}
    </NumberedChoices>
  );
}
