import { useState } from "react";

import type { Locale, Localized } from "../../../i18n/locales";
import { toolPath } from "../../../site/paths";
import {
  ChosenPanel,
  DonePanel,
  KeptPanel,
  LowerClarityPanel,
  ProblemPanel,
  TargetMissedPanel,
  TooLargePanel,
  WorkingPanel,
} from "../panels";
import sampleClear from "./sample-clear.jpg";
import sampleLower from "./sample-lower.jpg";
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

const untested: Localized<string> = {
  ar: "رقم مؤقت",
  en: "not tested yet",
};

const under500: Goal = { by: "size", bytes: 500 * KB };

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
          locale={locale}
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
          locale={locale}
          file={scan}
          over={{ by: "bytes", limit: 50 * MB }}
          limitNote={untested[locale]}
          onFiles={go("chosen")}
        />
      );
    case "too-many-pixels":
      return (
        <TooLargePanel
          locale={locale}
          file={{ ...photo, bytes: 30.4 * MB }}
          over={{ by: "pixels", limit: 50e6, width: 12000, height: 9000 }}
          limitNote={untested[locale]}
          onFiles={go("chosen")}
        />
      );
    case "damaged":
      return (
        <ProblemPanel
          locale={locale}
          file={photo}
          problem="damaged"
          onFiles={go("chosen")}
        />
      );
    case "stopped":
      return (
        <ProblemPanel
          locale={locale}
          file={plan}
          problem="stuck"
          onTryAgain={go("working")}
          onFiles={go("chosen")}
        />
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
            locale={locale}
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
            locale={locale}
            file={hard.emoji}
            over={{ by: "bytes", limit: 50 * MB }}
            limitNote={untested[locale]}
          />
        </>
      );
  }
}
