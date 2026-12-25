import { useEffect, useRef, useState } from "react";

import { Icon } from "../../components/icon";
import type { Localized } from "../../i18n/locales";
import { formatSizes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import type { BatchItem } from "../shared/batch";
import type { Describe } from "../shared/batch-panels";
import { editedName } from "../shared/file-names";
import { batchToolSpec, ImageBatchTool } from "../shared/image-batch-tool";
import { withChanges, type Changes } from "../shared/image-file";
import { shownSize, typeName } from "../shared/image-info";
import { BeforeAfter, Caption, ChangeNotes } from "../shared/image-parts";
import type { Resized } from "./engine";
import {
  firstAnswer,
  goalOf,
  missingField,
  planSize,
  type Answer,
  type Goal,
} from "./plan";
import { SizeQuestion } from "./question";
import { runResize } from "./run";
import { resizeText, type ResizeText } from "./text";

type ResizeDone =
  { name: "done"; version: Resized & { changes: Changes } } | { name: "kept" };
type Item = BatchItem<ResizeDone>;

const spec = batchToolSpec<Goal, ResizeDone>({
  work: async ({ file }, info, goal, options) => {
    const resized = await runResize({ file, info, goal }, options);
    return resized
      ? { name: "done", version: withChanges(typeName(info), resized) }
      : { name: "kept" };
  },
  nameOf: (name, { type, width, height }) =>
    editedName(name, type, `${width}x${height}`),
  zipName: "images-resized.zip",
});

const describeIn =
  (t: ResizeText): Describe<Goal, ResizeDone> =>
  (state) => {
    if (state.name === "kept") {
      return { note: { look: "text-ink-quiet", text: t.rowSame } };
    }
    const { enlarged, capped } = state.version;
    if (capped) return { note: { look: "text-warning", text: t.capped } };
    return enlarged
      ? { note: { look: "text-ink-quiet", text: t.enlarged } }
      : {};
  };
const describe: Localized<Describe<Goal, ResizeDone>> = {
  ar: describeIn(resizeText.ar),
  en: describeIn(resizeText.en),
};

/** What will happen, before the student starts it. */
function Advice({
  t,
  items,
  goal,
}: {
  t: ResizeText;
  items: Item[];
  goal: Goal | null;
}) {
  const known = items.flatMap(({ info }) => (info ? [info] : []));
  const plans = goal
    ? known.map((info) =>
        planSize(goal, shownSize(info), info.heic !== undefined),
      )
    : [];
  const single = items.length === 1;
  const larger = plans.filter(({ enlarged }) => enlarged).length;
  const tooLarge = plans.some(({ capped }) => capped);
  const size = known[0] && shownSize(known[0]);
  const [plan] = plans;
  return (
    <div>
      {single
        ? size && (
            <p>
              {/* The fields already show the dimensions that were typed. */}
              {plan && (plan.capped || goal?.by === "percent")
                ? t.fromTo([size.width, size.height], [plan.width, plan.height])
                : t.now(size.width, size.height)}
            </p>
          )
        : goal?.by === "pixels" &&
          !(goal.width && goal.height) && <Caption>{t.eachImage}</Caption>}
      {items.some(({ info }) => info?.heic) && <Caption>{t.heicToJpg}</Caption>}
      <div role="status" className="text-note font-bold text-warning">
        {larger > 0 && !tooLarge && (
          <p>{single ? t.willEnlarge : t.someEnlarge(larger)}</p>
        )}
        {plans.some(({ stretched }) => stretched) && <p>{t.willStretch}</p>}
        {tooLarge && <p>{t.willCap}</p>}
      </div>
    </div>
  );
}

const sizeText = ({ width, height }: { width: number; height: number }) =>
  `${width}×${height}`;

export function ImageResize({ tool }: { tool: ToolData }) {
  const t = resizeText[tool.locale];
  const [answer, setAnswer] = useState<Answer>(firstAnswer);
  const [asked, setAsked] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const goal = goalOf(answer);
  const missing = asked && goal === null ? missingField(answer) : null;

  // Only when the student pressed the button, not while a number is typed.
  const wantsFocus = useRef(false);
  useEffect(() => {
    if (!wantsFocus.current) return;
    wantsFocus.current = false;
    field.current?.focus();
  });

  return (
    <ImageBatchTool
      tool={tool}
      t={t}
      spec={spec}
      describe={describe[tool.locale]}
      goal={goal}
      onMissing={() => {
        // The field is marked now, or only after the next render.
        if (asked) field.current?.focus();
        else wantsFocus.current = true;
        setAsked(true);
      }}
      question={(items) => (
        <SizeQuestion
          t={t}
          answer={answer}
          original={
            items.length === 1 && items[0].info
              ? shownSize(items[0].info)
              : null
          }
          missing={missing}
          fieldRef={field}
          onAnswer={setAnswer}
        />
      )}
      advice={(items) => <Advice t={t} items={items} goal={goal} />}
      one={(state, { shown }) => {
        if (state.name === "kept") {
          return {
            tone: "success",
            title: t.same,
            children: <p>{t.sameWhy}</p>,
          };
        }
        const { version } = state;
        const { type, whitened } = version.changes;
        const [before, after] = formatSizes([shown.bytes, version.bytes]);
        return {
          tone: version.capped ? "warning" : "success",
          title: t.done,
          children: (
            <>
              <BeforeAfter
                t={t}
                original={sizeText(version.original)}
                result={sizeText(version)}
              />
              {version.capped ? (
                <p className="font-bold text-warning desk:text-lead">
                  {t.capped}
                </p>
              ) : (
                <p className="flex items-center gap-2 font-bold text-success desk:text-lead">
                  <span className="-ms-1">
                    <Icon name="check" />
                  </span>
                  {t.asWanted}
                </p>
              )}
              <p>
                {t.fileSize(before, after)} {version.enlarged && t.enlarged}
              </p>
              <ChangeNotes t={t} changes={{ type, whitened }} />
            </>
          ),
        };
      }}
      several={(items) => {
        const capped = items.filter(
          ({ state }) => state.name === "done" && state.version.capped,
        ).length;
        return {
          warning: capped > 0,
          children: capped > 0 && (
            <p className="font-bold text-warning desk:text-lead">
              {t.someCapped(capped)}
            </p>
          ),
        };
      }}
    />
  );
}
