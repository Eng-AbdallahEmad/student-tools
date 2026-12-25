import { useState } from "react";

import type { Locale } from "../../../i18n/locales";
import { toolPath } from "../../../site/paths";
import {
  ChosenPanel,
  DonePanel,
  KeptPanel,
  LowerClarityPanel,
  TargetMissedPanel,
} from "../panels";
import {
  SeveralChosenPanel,
  SeveralDonePanel,
  SeveralWorkingPanel,
} from "../several-panels";
import type { BatchItem, ItemState } from "../batch";
import type { ImageType } from "../../shared/image-info";
import type { Changes } from "../../shared/image-file";
import { maxInputBytes, maxPixels } from "../../shared/limits";
import type { ImageFile } from "../../shared/image-parts";
import sampleClear from "./sample-clear.jpg";
import sampleLower from "./sample-lower.jpg";
import {
  ProblemPanel,
  TooLargePanel,
  WorkingPanel,
} from "../../shared/image-panels";
import { compressText } from "../text";
import { firstAnswer, type Goal, type SizeAnswer } from "../goal";
import { previewPath, type PreviewState } from "./states";

// Sample data for looking at the design. Nothing here is a real result, and no
// file is read. This module must never be part of the production build.

const KB = 1000;
const MB = 1000 * KB;

const photo = {
  name: "واجب_الإحصاء_صفحة_1_IMG_20261214.jpg",
  bytes: 4.8 * MB,
};
const plan = {
  name: "مشروع_التخرج_لوحة_المخطط_العام_بعد_تعديلات_الدكتور_final_v7.png",
  bytes: 6.2 * MB,
};
const scan = { name: "Final Project - scan_600dpi.png", bytes: 68.4 * MB };

/** Kept as a regression page: every value here once broke something or could. */
const hard = {
  longArabic: {
    name: "تقرير_مشروع_التخرج_قسم_هندسة_الاتصالات_والإلكترونيات_الفصل_الدراسي_الثاني_النسخة_النهائية_بعد_مراجعة_الدكتور_المشرف.jpeg",
    bytes: 180 * KB,
  },
  oneLongWord: {
    name: "WhatsAppBusinessDocumentScannerProfessionalExport20261214093512.png",
    bytes: 9.7 * MB,
  },
  noExtension: { name: "صورة", bytes: 24.6 * MB },
  mixed: {
    name: "Lab 3 (نهائي) - قياس الجهد v2.1 [copy] (1).webp",
    bytes: 48 * MB,
  },
  dated: { name: "واجب 14-12-2026 نهائي.jpg", bytes: 999.7 * KB },
  emoji: { name: "🎓 حفل التخرج ❤️.png", bytes: 1.4 * 1000 * MB },
};

const under500: Goal = { by: "size", bytes: 500 * KB };

const waiting: ItemState = { name: "waiting" };
const ready = (
  bytes: number,
  {
    missed = false,
    changes = {},
    type = "jpg",
  }: { missed?: boolean; changes?: Changes; type?: ImageType } = {},
): ItemState => ({
  name: missed ? "missed" : "done",
  version: {
    bytes,
    type,
    width: 2268,
    height: 3024,
    original: { width: 3024, height: 4032 },
    blob: new Blob(),
    changes,
  },
});
const smaller: Changes = {
  dimensions: { now: [2268, 3024], before: [3024, 4032] },
};

const batch = (...rows: [file: ImageFile, state: ItemState][]): BatchItem[] =>
  rows.map(([shown, state], id) => ({
    id,
    shown,
    state,
    file: new File([], shown.name),
    check: Promise.resolve({ ok: false, problem: "empty" }),
  }));

const page = (number: number, megabytes: number) => ({
  name: `واجب_الإحصاء_صفحة_${number}.jpg`,
  bytes: megabytes * MB,
});
const pages = [page(1, 4.8), page(2, 5.1), page(3, 4.6), page(4, 5.3)];
const chat = {
  name: "Screenshot_20261214-093512_WhatsApp.png",
  bytes: 1.9 * MB,
};
const damaged: ItemState = { name: "problem", problem: "damaged" };

/** Seven images with every kind of row. */
const mixed = batch(
  [pages[0], ready(463 * KB, { changes: smaller })],
  [chat, ready(388 * KB, { changes: { type: { from: "PNG", to: "JPG" } } })],
  [page(3, 4.6), damaged],
  [
    { name: "شعار_الكلية.png", bytes: 212 * KB },
    { name: "kept", under: true },
  ],
  [plan, ready(612 * KB, { missed: true })],
  [
    { name: "صورة_السبورة.webp", bytes: 640 * KB },
    { name: "kept", under: false },
  ],
  [
    { name: "IMG_20261214_panorama.jpg", bytes: 18.2 * MB },
    {
      name: "too-large",
      over: { by: "pixels", limit: maxPixels, width: 12000, height: 4000 },
    },
  ],
);

const lab = (part: string) => ({
  name: `تقرير_المعمل_الأسبوع_الثالث_تجربة_${part}_النسخة_النهائية_بعد_المراجعة.jpg`,
  bytes: 3.1 * MB,
});
/** Names and states that are hard to fit, or that look the same. */
const hardBatch = batch(
  [hard.longArabic, ready(48 * KB)],
  [
    hard.oneLongWord,
    ready(1.2 * MB, {
      missed: true,
      changes: { ...smaller, type: { from: "PNG", to: "JPG" } },
    }),
  ],
  [lab("قياس_الجهد"), ready(499.8 * KB)],
  [lab("قياس_التيار"), ready(499.8 * KB)],
  [{ name: "a.jpg", bytes: 999.7 * KB }, ready(999.2 * KB)],
  [{ name: "صورة", bytes: 24.6 * MB }, ready(96 * KB)],
  [
    hard.mixed,
    { name: "too-large", over: { by: "bytes", limit: maxInputBytes } },
  ],
  [hard.dated, damaged],
  [hard.emoji, { name: "problem", problem: "wrong-type" }],
  [{ ...hard.dated, name: "2026-12-14 (1).jpg" }, waiting],
);

const several = {
  chosen: batch(
    ...pages.map((file): [ImageFile, ItemState] => [file, waiting]),
    [chat, waiting],
  ),
  working: batch(
    [pages[0], ready(463 * KB, { changes: smaller })],
    [pages[1], ready(471 * KB, { changes: smaller })],
    [pages[2], { name: "working" }],
    [pages[3], waiting],
    [chat, waiting],
  ),
  done: batch(
    [pages[0], ready(463 * KB, { changes: smaller })],
    [pages[1], ready(471 * KB, { changes: smaller })],
    [pages[2], ready(458 * KB, { changes: smaller })],
    [pages[3], ready(466 * KB, { changes: smaller })],
    [chat, ready(388 * KB, { changes: { type: { from: "PNG", to: "JPG" } } })],
  ),
  noQuality: batch(
    [pages[0], ready(463 * KB)],
    [plan, ready(5.4 * MB, { type: "png" })],
    [
      { name: "شعار_الكلية.png", bytes: 212 * KB },
      { name: "kept", under: false, noQuality: true },
    ],
  ),
  cancelled: batch(
    [pages[0], ready(463 * KB, { changes: smaller })],
    [pages[1], ready(471 * KB, { changes: smaller })],
    [pages[2], waiting],
    [pages[3], waiting],
    [chat, waiting],
  ),
  refused: batch(
    [pages[0], waiting],
    [
      { name: "ملخص المحاضرة.pdf", bytes: 1.1 * MB },
      { name: "problem", problem: "wrong-type" },
    ],
    [
      page(3, 26.2),
      { name: "too-large", over: { by: "bytes", limit: maxInputBytes } },
    ],
  ),
};

function answerFor(state: PreviewState): SizeAnswer {
  switch (state) {
    case "worst-case":
      return { ...firstAnswer, choice: 200 * KB };
    case "other-size":
      return { ...firstAnswer, choice: "other" };
    case "quality":
      return { ...firstAnswer, choice: "other", otherBy: "quality" };
    default:
      return firstAnswer;
  }
}

export function PreviewPanel({
  locale,
  state,
}: {
  locale: Locale;
  state: PreviewState;
}) {
  const [answer, setAnswer] = useState(answerFor(state));
  const go = (next: PreviewState) => () =>
    window.location.assign(previewPath(locale, next));
  const restart = () =>
    window.location.assign(toolPath(locale, "image-compress"));

  switch (state) {
    case "chosen":
    case "other-size":
    case "quality":
      return (
        <ChosenPanel
          locale={locale}
          file={photo}
          answer={answer}
          onAnswer={setAnswer}
          onStart={go("working")}
          onFiles={go("chosen")}
        />
      );
    case "working":
      return (
        <WorkingPanel
          t={compressText[locale]}
          file={photo}
          percent={62}
          onCancel={go("chosen")}
        />
      );
    case "done":
      return (
        <DonePanel
          locale={locale}
          file={photo}
          resultBytes={463 * KB}
          goal={under500}
          changes={{ dimensions: { now: [2268, 3024], before: [3024, 4032] } }}
          onAnother={restart}
        />
      );
    case "target-missed":
      return (
        <TargetMissedPanel
          locale={locale}
          file={plan}
          resultBytes={312 * KB}
          targetBytes={200 * KB}
          changes={{ type: { from: "PNG", to: "JPG" } }}
          onGoSmaller={go("lower-clarity")}
          onChangeTarget={go("other-size")}
          onAnother={restart}
        />
      );
    case "lower-clarity":
      return (
        <LowerClarityPanel
          locale={locale}
          current={{ src: sampleClear, bytes: 312 * KB }}
          smaller={{ src: sampleLower, bytes: 196 * KB }}
          targetBytes={200 * KB}
          onBack={go("target-missed")}
        />
      );
    case "kept":
      return (
        <KeptPanel
          locale={locale}
          file={{ ...photo, bytes: 412 * KB }}
          goal={under500}
          onAnother={restart}
        />
      );
    case "not-smaller":
      return (
        <KeptPanel
          locale={locale}
          file={{ ...plan, bytes: 612 * KB }}
          goal={under500}
          onGoSmaller={go("lower-clarity")}
          onAnother={restart}
        />
      );
    case "error":
      return (
        <TooLargePanel
          t={compressText[locale]}
          file={scan}
          over={{ by: "bytes", limit: maxInputBytes }}
          onFiles={go("chosen")}
        />
      );
    case "too-many-pixels":
      return (
        <TooLargePanel
          t={compressText[locale]}
          file={{ ...photo, bytes: 18.2 * MB }}
          over={{
            by: "pixels",
            limit: maxPixels,
            width: 12000,
            height: 4000,
          }}
          onFiles={go("chosen")}
        />
      );
    case "damaged":
      return (
        <ProblemPanel
          t={compressText[locale]}
          file={photo}
          problem="damaged"
          onFiles={go("chosen")}
        />
      );
    case "stopped":
      return (
        <ProblemPanel
          t={compressText[locale]}
          file={plan}
          problem="stuck"
          onTryAgain={go("working")}
          onFiles={go("chosen")}
        />
      );
    case "smaller-failed":
      return (
        <ProblemPanel
          t={compressText[locale]}
          file={plan}
          problem="stuck"
          current={{ bytes: 312 * KB, canDownload: true }}
          onBack={go("target-missed")}
          onTryAgain={go("working")}
        />
      );
    case "no-quality":
      return (
        <DonePanel
          locale={locale}
          file={plan}
          resultBytes={5.4 * MB}
          goal={{ by: "quality", percent: 30 }}
          noQuality
          onSetSize={go("other-size")}
          onAnother={restart}
        />
      );
    case "several-no-quality":
      return (
        <SeveralDonePanel
          locale={locale}
          items={several.noQuality}
          goal={{ by: "quality", percent: 30 }}
          onSetSize={go("several-chosen")}
          onAnother={restart}
        />
      );
    case "several-chosen":
    case "several-refused":
      return (
        <SeveralChosenPanel
          locale={locale}
          items={state === "several-chosen" ? several.chosen : several.refused}
          answer={answer}
          onAnswer={setAnswer}
          onStart={go("several-working")}
          onFiles={go("several-chosen")}
        />
      );
    case "several-working":
      return (
        <SeveralWorkingPanel
          locale={locale}
          items={several.working}
          goal={under500}
          progress={{ share: 0.52, position: 3, total: 5 }}
          onCancel={go("several-cancelled")}
        />
      );
    case "several-done":
    case "several-mixed":
    case "several-cancelled":
      return (
        <SeveralDonePanel
          locale={locale}
          items={
            {
              "several-done": several.done,
              "several-mixed": mixed,
              "several-cancelled": several.cancelled,
            }[state]
          }
          goal={under500}
          onDownloadAll={() => Promise.resolve()}
          onRest={go("several-working")}
          onAnother={restart}
        />
      );
    case "several-worst-case":
      return (
        <>
          <SeveralDonePanel
            locale={locale}
            items={hardBatch}
            goal={{ by: "size", bytes: 1 * MB }}
            onDownloadAll={() => Promise.reject(new Error("sample"))}
          />
          <SeveralWorkingPanel
            locale={locale}
            items={hardBatch.map((item) => ({ ...item, state: waiting }))}
            goal={under500}
            progress={{ share: 0.004, position: 1, total: 128 }}
          />
          <SeveralDonePanel
            locale={locale}
            items={several.chosen}
            goal={under500}
            stopped="load"
          />
          <SeveralDonePanel
            locale={locale}
            items={batch([pages[0], ready(463 * KB)], [pages[1], damaged])}
            goal={under500}
          />
          <SeveralDonePanel
            locale={locale}
            items={batch(
              [chat, { name: "kept", under: true }],
              [chat, { name: "kept", under: true }],
            )}
            goal={under500}
          />
        </>
      );
    case "worst-case":
      return (
        <>
          <ChosenPanel
            locale={locale}
            file={hard.longArabic}
            answer={answer}
            onAnswer={setAnswer}
          />
          <WorkingPanel
            t={compressText[locale]}
            file={hard.oneLongWord}
            percent={100 / 3}
          />
          <DonePanel
            locale={locale}
            file={hard.dated}
            resultBytes={499.8 * KB}
            goal={under500}
          />
          <DonePanel
            locale={locale}
            file={hard.noExtension}
            resultBytes={96 * KB}
            goal={{ by: "size", bytes: 100 * KB }}
          />
          <TargetMissedPanel
            locale={locale}
            file={hard.mixed}
            resultBytes={230 * KB}
            targetBytes={200 * KB}
          />
          <TooLargePanel
            t={compressText[locale]}
            file={hard.emoji}
            over={{ by: "bytes", limit: maxInputBytes }}
          />
        </>
      );
  }
}
