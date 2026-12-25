import { Button } from "../../components/button";
import { Icon } from "../../components/icon";
import { QuantityGrid } from "../../components/quantity-grid";
import type { Locale, Localized } from "../../i18n/locales";
import { formatSizes } from "../../site/format-bytes";
import {
  ChosenImages,
  headOf,
  SeveralResultPanel,
  SeveralWorkingPanel as AnySeveralWorkingPanel,
  totalBytes,
  type Describe,
  type ResultActions,
} from "../shared/batch-panels";
import type { Problem } from "../shared/image-file";
import { BeforeAfter, Caption } from "../shared/image-parts";
import { resultBubbles } from "../shared/quantity";
import {
  summaryOf,
  type BatchItem,
  type BatchProgress,
  type CompressDone,
} from "./batch";
import { targetSizes, type Goal } from "./goal";
import { ignoresQuality } from "./image";
import { SizeQuestion, useStart, type AnswerProps } from "./size-question";
import { compressText, type CompressText } from "./text";

/** The goal was a quality, and this image has none. */
const hasNoQuality = (state: BatchItem["state"], goal: Goal): boolean =>
  "version" in state
    ? ignoresQuality(goal, state.version)
    : state.name === "kept" && state.noQuality === true;

const describeIn =
  (t: CompressText): Describe<Goal, CompressDone> =>
  (state, goal) => {
    const limitBytes = goal.by === "size" ? goal.bytes : undefined;
    const noQuality = hasNoQuality(state, goal);
    if (state.name === "kept") {
      if (state.under) {
        return { note: { look: "text-ink-quiet", text: t.rowUnder } };
      }
      const text = noQuality
        ? `${t.rowNotSmaller} ${t.noQuality}`
        : t.rowNotSmaller;
      return { note: { look: "text-warning", text } };
    }
    return {
      limitBytes,
      fact: noQuality ? t.noQuality : undefined,
      note:
        state.name === "missed"
          ? { look: "text-warning", text: t.rowOver }
          : undefined,
    };
  };
const describe: Localized<Describe<Goal, CompressDone>> = {
  ar: describeIn(compressText.ar),
  en: describeIn(compressText.en),
};

export function SeveralChosenPanel({
  locale,
  items,
  answer,
  onAnswer,
  onStart,
  onFiles,
  onBack,
}: {
  locale: Locale;
  items: BatchItem[];
  onStart?: (goal: Goal) => void;
  onFiles?: (files: File[]) => void;
  /** Only when there is a result for another goal, which is not lost. */
  onBack?: () => void;
} & AnswerProps) {
  const t = compressText[locale];
  const { goal, start, numberMissing, numberRef } = useStart(answer, onStart);
  const [totalSize, ...sizeTexts] = formatSizes([
    totalBytes(items),
    ...targetSizes,
  ]);
  return (
    <>
      <SizeQuestion
        t={t}
        sizeTexts={sizeTexts}
        answer={answer}
        onAnswer={onAnswer}
        numberMissing={numberMissing}
        numberRef={numberRef}
      />
      <ChosenImages
        t={t}
        number={2}
        items={items}
        totalSize={totalSize}
        onStart={start}
        onFiles={onFiles}
        onBack={onBack}
      >
        <Caption>
          {goal?.by === "quality" ? t.qualityNote : t.forEach}{" "}
          {items.some(({ info }) => info?.heic) && t.heicToJpg}
        </Caption>
      </ChosenImages>
    </>
  );
}

export function SeveralWorkingPanel({
  locale,
  ...props
}: {
  locale: Locale;
  items: BatchItem[];
  goal: Goal;
  progress: BatchProgress;
  onCancel?: () => void;
  onDownload?: ResultActions["onDownload"];
}) {
  return (
    <AnySeveralWorkingPanel
      t={compressText[locale]}
      describe={describe[locale]}
      {...props}
    />
  );
}

export function SeveralDonePanel({
  locale,
  items,
  goal,
  stopped = null,
  onSetSize,
  ...actions
}: ResultActions & {
  locale: Locale;
  items: BatchItem[];
  goal: Goal;
  /** What stopped all the images that are left. */
  stopped?: Problem | null;
  /** The same images again, with a target size. */
  onSetSize?: () => void;
}) {
  const t = compressText[locale];
  const summary = summaryOf(items);
  const { total, ready, compressed, missed, kept, keptUnder } = summary;
  const bySize = goal.by === "size";
  const over = missed + (bySize ? kept - keptUnder : 0);
  const [before, after, target] = formatSizes([
    summary.before,
    summary.after,
    ...(bySize ? [goal.bytes] : []),
  ]);
  const share = resultBubbles({
    original: summary.before,
    result: summary.after,
    target: Infinity,
  });
  const noQuality = items.some(({ state }) => hasNoQuality(state, goal));
  const nothingNew = !stopped && compressed === 0 && ready === total;
  return (
    <SeveralResultPanel
      t={t}
      head={
        !nothingNew
          ? headOf(t, { ...summary, made: compressed }, stopped, over > 0)
          : keptUnder === total
            ? { tone: "success", title: t.allUnder }
            : { tone: "warning", title: t.noneSmaller }
      }
      items={items}
      goal={goal}
      describe={describe[locale]}
      stopped={stopped}
      action={
        noQuality && (
          <Button variant="secondary" onClick={onSetSize}>
            {t.useSize}
          </Button>
        )
      }
      {...actions}
    >
      {compressed > 0 && (
        <>
          <BeforeAfter t={t} original={before} result={after} />
          {over > 0 ? (
            <p className="font-bold text-warning desk:text-lead">
              {t.someOver(over, target)}
            </p>
          ) : (
            // It would be true for some of the images only.
            !noQuality && (
              <p className="flex items-center gap-2 font-bold text-success desk:text-lead">
                <span className="-ms-1">
                  <Icon name="check" />
                </span>
                {bySize ? t.eachMet(target) : t.atQuality(goal.percent)}
              </p>
            )
          )}
          {summary.after < summary.before ? (
            <>
              <QuantityGrid filled={share.left} erasing />
              <Caption>{t.leftSeveral(share)}</Caption>
            </>
          ) : (
            <p>{t.jpgLarger}</p>
          )}
        </>
      )}
      {noQuality && (
        <p>
          <strong>{t.noQuality}</strong> {t.sizeInstead}
        </p>
      )}
    </SeveralResultPanel>
  );
}
