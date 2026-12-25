import { useId, type Ref } from "react";

import { ChoiceBubbles } from "../../components/choice-bubbles";
import { NumberedChoices } from "../../components/sheet-section";
import {
  percentRange,
  percents,
  pixelRange,
  shownFields,
  turnLock,
  type,
  type Answer,
  type Size,
} from "./plan";
import type { ResizeText } from "./text";

/** A field in which a number is typed, with its name above it. */
function NumberField({
  label,
  value,
  placeholder,
  wrong,
  noteId,
  inputRef,
  onType,
}: {
  label: string;
  value: string;
  placeholder?: string;
  wrong: boolean;
  noteId: string;
  inputRef?: Ref<HTMLInputElement>;
  onType: (text: string) => void;
}) {
  const id = useId();
  return (
    <div className="grid">
      <label htmlFor={id} className="text-small font-bold">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={9}
        dir="ltr"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onType(event.target.value)}
        aria-invalid={wrong || undefined}
        aria-describedby={wrong ? noteId : undefined}
        className={`h-11 w-20 rounded-full border-2 bg-ground px-2 text-center text-lead leading-9 desk:w-24 placeholder:text-small placeholder:overflow-visible placeholder:text-ink-quiet ${wrong ? "border-danger" : "border-line"}`}
      />
    </div>
  );
}

/** Question 1. The tool owns the answer, so it stays in every state. */
export function SizeQuestion({
  t,
  answer,
  original,
  missing,
  fieldRef,
  onAnswer,
}: {
  t: ResizeText;
  answer: Answer;
  /** Null when there is no image yet, or more than one. */
  original: Size | null;
  /** The field without a usable number, once the student wants to start. */
  missing: "width" | "height" | "percent" | null;
  /** The field that needs the focus when something is missing. */
  fieldRef: Ref<HTMLInputElement>;
  onAnswer: (answer: Answer) => void;
}) {
  const noteId = useId();
  const { choice, locked, typed } = answer;
  const fields = shownFields(answer, original);
  const range = missing === "percent" ? percentRange : pixelRange;
  const side = (name: "width" | "height") => (
    <NumberField
      label={t[name]}
      value={fields[name]}
      placeholder={locked && typed !== name ? t.automatic : undefined}
      wrong={missing === name}
      noteId={noteId}
      inputRef={missing === name ? fieldRef : undefined}
      onType={(text) => onAnswer(type(answer, name, text))}
    />
  );
  return (
    <NumberedChoices number={1} title={t.question}>
      <ChoiceBubbles
        name="new-dimensions"
        value={String(choice)}
        onChange={(value) =>
          onAnswer({
            ...answer,
            choice:
              value === "pixels" || value === "percent" ? value : Number(value),
          })
        }
        choices={[
          { value: "pixels", label: t.pixels },
          ...percents.map((percent) => ({
            value: String(percent),
            label: <bdi dir="ltr">{percent}%</bdi>,
          })),
          { value: "percent", label: t.otherPercent },
        ]}
      />
      {typeof choice !== "number" && (
        <div className="px-3.5 pb-2.5 desk:px-7 desk:pb-4">
          <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
            {choice === "pixels" ? (
              <>
                {side("width")}
                <span aria-hidden="true" className="pb-2 font-bold">
                  ×
                </span>
                {side("height")}
                <label className="ms-auto flex min-h-11 cursor-pointer items-center gap-2 text-small font-bold desk:ms-6">
                  <input
                    type="checkbox"
                    checked={locked}
                    onChange={() => onAnswer(turnLock(answer, original))}
                    className="size-5 cursor-pointer accent-line"
                  />
                  {t.lock}
                </label>
              </>
            ) : (
              <>
                <NumberField
                  label={t.percent}
                  value={answer.percent}
                  wrong={missing === "percent"}
                  noteId={noteId}
                  inputRef={missing === "percent" ? fieldRef : undefined}
                  onType={(percent) => onAnswer({ ...answer, percent })}
                />
                <span className="pb-2 font-bold">%</span>
              </>
            )}
          </div>
          {missing && (
            <p
              id={noteId}
              role="alert"
              className="pt-1 text-note font-bold text-danger"
            >
              {t.typedRange(range.min, range.max)}
            </p>
          )}
        </div>
      )}
    </NumberedChoices>
  );
}
