import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import { dimensionsAr, imageText } from "../shared/image-text";

const common = imageText(
  {
    verb: "تغيير أبعاد",
    noun: "تغيير الأبعاد",
    onIt: "تغيير أبعادها",
    notDone: "لم تتغيّر أبعاد",
    rowNotDone: "لم تتغيّر",
  },
  { verb: "Resize", ing: "Resizing", noun: "resizing", done: "resized" },
);

const ar = {
  ...common.ar,
  // "تغيير الصورة" beside "تغيير أبعاد الصورة" is too easy to mix up.
  change: common.ar.chooseOther,
  changeSeveral: common.ar.otherImages,
  again: "تغيير الأبعاد المطلوبة",
  question: "الأبعاد المطلوبة",
  pixels: "بالبكسل",
  otherPercent: "نسبة أخرى",
  width: "العرض",
  height: "الارتفاع",
  percent: "النسبة",
  lock: "تثبيت النسبة",
  automatic: "تلقائي",
  typedRange: (min: number, max: number) =>
    `رقم صحيح من ${ltr(String(min))} إلى ${ltr(String(max))}.`,
  now: (width: number, height: number) =>
    `الأبعاد الحالية ${dimensionsAr(width, height)}.`,
  fromTo: (before: [number, number], after: [number, number]) =>
    `الأبعاد من ${dimensionsAr(...before)} إلى ${dimensionsAr(...after)}.`,
  eachImage: "البعد الآخر يتبع نسبة كل صورة.",
  willEnlarge: "ستصبح الصورة أكبر من الأصل، وقد تبدو أقل وضوحًا.",
  someEnlarge: (count: number) =>
    count === 1
      ? "صورة واحدة ستكبر، وقد تبدو أقل وضوحًا."
      : `الصور التي ستكبر: ${count}، وقد تبدو أقل وضوحًا.`,
  willStretch: "شكل الصورة سيتغيّر، لأن العرض والارتفاع لا يناسبان نسبتها.",
  willCap: "المطلوب أكبر مما يمكن حفظه. هذه أكبر أبعاد ممكنة.",
  enlarged: "الصورة أكبر من الأصل، وقد تبدو أقل وضوحًا.",
  capped: "هذه أكبر أبعاد يمكن حفظها، وليست الأبعاد المطلوبة.",
  asWanted: "بالأبعاد المطلوبة",
  someCapped: (count: number) =>
    `عدد الصور التي لم تصل إلى الأبعاد المطلوبة: ${count}`,
  fileSize: (before: string, after: string) =>
    `حجم الملف الآن ${ltr(after)} بدلًا من ${ltr(before)}.`,
  same: "الصورة بهذه الأبعاد بالفعل",
  sameWhy: "لا تحتاج إلى تغيير. يمكن استخدام الملف الأصلي كما هو.",
  rowSame: "بهذه الأبعاد بالفعل، لذلك بقيت كما هي.",
};

export type ResizeText = typeof ar;

const en: ResizeText = {
  ...common.en,
  change: common.en.chooseOther,
  changeSeveral: common.en.otherImages,
  again: "Change the new dimensions",
  question: "New dimensions",
  pixels: "In pixels",
  otherPercent: "Other percent",
  width: "Width",
  height: "Height",
  percent: "Percent",
  lock: "Keep the ratio",
  automatic: "Auto",
  typedRange: (min, max) => `A whole number from ${min} to ${max}.`,
  now: (width, height) => `The dimensions are ${width}×${height}.`,
  fromTo: (before, after) => `From ${before.join("×")} to ${after.join("×")}.`,
  eachImage: "The other side follows the ratio of each image.",
  willEnlarge:
    "The image will be larger than the original, and may look less sharp.",
  someEnlarge: (count) =>
    `${count === 1 ? "1 image" : `${count} images`} will be larger, and may look less sharp.`,
  willStretch:
    "The image will look stretched, because this width and height do not match its ratio.",
  willCap:
    "The tool cannot save an image that large. These are the largest dimensions.",
  enlarged: "The image is larger than the original, and may look less sharp.",
  capped:
    "These are the largest dimensions that can be saved, not the ones you asked for.",
  asWanted: "The dimensions you asked for",
  someCapped: (count) =>
    `${count === 1 ? "1 image" : `${count} images`} did not reach the dimensions you asked for`,
  fileSize: (before, after) =>
    `The file size is now ${after} instead of ${before}.`,
  same: "The image already has these dimensions",
  sameWhy: "It needs no change. You can use the original file as it is.",
  rowSame: "It already has these dimensions, so it was kept as it is.",
};

export const resizeText: Localized<ResizeText> = { ar, en };
