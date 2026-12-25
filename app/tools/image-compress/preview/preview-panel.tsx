import { useState } from "react";

import type { Locale, Localized } from "../../../i18n/locales";
import { toolPath } from "../../../site/paths";
import {
  ChosenPanel,
  DonePanel,
  LowerClarityPanel,
  TargetMissedPanel,
  TooLargePanel,
  WorkingPanel,
} from "../panels";
import sampleClear from "./sample-clear.jpg";
import sampleLower from "./sample-lower.jpg";
import { defaultTargetBytes, type TargetBytes } from "../target-size";
import { previewPath, type PreviewState } from "./states";

// Sample data for looking at the design. Nothing here is a real result, and no
// file is read. This module must never be part of the production build.

const KB = 1024;
const MB = 1024 * KB;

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
  dated: { name: "واجب 14-12-2026 نهائي.jpg", bytes: 1023.7 * KB },
  emoji: { name: "🎓 حفل التخرج ❤️.png", bytes: 1.4 * 1024 * MB },
};

const untested: Localized<string> = {
  ar: "رقم مؤقت",
  en: "not tested yet",
};

export function PreviewPanel({
  locale,
  state,
}: {
  locale: Locale;
  state: PreviewState;
}) {
  const [targetBytes, setTargetBytes] = useState<TargetBytes>(
    state === "worst-case" ? 200 * KB : defaultTargetBytes,
  );
  const go = (next: PreviewState) => () =>
    window.location.assign(previewPath(locale, next));
  const restart = () =>
    window.location.assign(toolPath(locale, "image-compress"));

  switch (state) {
    case "chosen":
      return (
        <ChosenPanel
          locale={locale}
          file={photo}
          targetBytes={targetBytes}
          onTargetChange={setTargetBytes}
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
          targetBytes={500 * KB}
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
          onGoSmaller={go("lower-clarity")}
        />
      );
    case "lower-clarity":
      return (
        <LowerClarityPanel
          locale={locale}
          current={{ src: sampleClear, bytes: 312 * KB }}
          smaller={{ src: sampleLower, bytes: 196 * KB }}
          onBack={go("target-missed")}
        />
      );
    case "error":
      return (
        <TooLargePanel
          locale={locale}
          file={scan}
          limitBytes={50 * MB}
          limitNote={untested[locale]}
          onFiles={go("chosen")}
        />
      );
    case "worst-case":
      return (
        <>
          <ChosenPanel
            locale={locale}
            file={hard.longArabic}
            targetBytes={targetBytes}
            onTargetChange={setTargetBytes}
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
            targetBytes={500 * KB}
          />
          <DonePanel
            locale={locale}
            file={hard.noExtension}
            resultBytes={96 * KB}
            targetBytes={100 * KB}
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
            limitBytes={50 * MB}
            limitNote={untested[locale]}
          />
        </>
      );
  }
}
