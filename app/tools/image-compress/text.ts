import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import type { ResultShare } from "./quantity";

function bubblesAr(count: number): string {
  if (count === 1) return "دائرة واحدة";
  if (count === 2) return "دائرتان";
  return count <= 10 ? `${count} دوائر` : `${count} دائرة`;
}

const ar = {
  size: "الحجم المطلوب",
  under: "أقل من",
  otherSize: "حجم آخر",
  images: "الصور",
  image: "الصورة",
  choose: "اختيار الصور",
  drop: "إفلات الصور هنا",
  compress: "ضغط الصورة",
  change: "تغيير الصورة",
  eachBubble: `كل دائرة ${ltr("1%")} من حجم الصورة.`,
  targetIs: (count: number) =>
    count === 0
      ? "المطلوب أقل من دائرة واحدة."
      : `المطلوب يساوي ${bubblesAr(count)}.`,
  alreadyUnder: "حجم الصورة أقل من الحجم المطلوب بالفعل.",
  working: "جارٍ ضغط الصورة",
  progress: (percent: number) => `اكتمل ${ltr(`${percent}%`)}`,
  keepOpen: "يجب أن تبقى الصفحة مفتوحة حتى ينتهي الضغط.",
  cancel: "إلغاء",
  before: "قبل",
  after: "بعد",
  done: "الصورة جاهزة",
  met: (size: string) => `أقل من ${ltr(size)}، كما هو مطلوب`,
  left: ({ left, smallerBy, underOne }: ResultShare) => {
    if (underOne) {
      return `بقي أقل من ${ltr("1%")} من حجم الصورة، وتمثله دائرة واحدة.`;
    }
    if (smallerBy === 0) return `الصورة أصغر بأقل من ${ltr("1%")}.`;
    return `بقيت ${bubblesAr(left)} من 100: الصورة أصغر بنسبة ${ltr(`${smallerBy}%`)}.`;
  },
  download: "تنزيل الصورة",
  downloadSize: (size: string) => `تنزيل الصورة، ${ltr(size)}`,
  another: "ضغط صورة أخرى",
  unchanged: "الملف الأصلي لم يتغيّر.",
  missed: "الصورة أصغر، لكنها فوق الحجم المطلوب",
  wanted: (size: string) => `المطلوب: أقل من ${ltr(size)}`,
  missedWhy: ({ left, over, underOne }: ResultShare) => {
    const wanted = left - over;
    const share = underOne
      ? `بقي أقل من ${ltr("1%")} من حجم الصورة، ولم يصل إلى الحجم المطلوب.`
      : `بقيت ${bubblesAr(left)}، والمطلوب ${wanted === 0 ? "أقل من واحدة" : wanted}.`;
    return `${share} التصغير أكثر من ذلك قد يجعل الكتابة غير مقروءة.`;
  },
  goSmaller: "تصغير أكثر مع وضوح أقل",
  lower: "هذه النسخة أقل وضوحًا",
  lowerWarning: "قد يصعب قراءة الكتابة الصغيرة.",
  lowerAdvice: "يُفضّل التأكد من المعاينة قبل التنزيل.",
  current: "الحالية",
  smaller: "الأصغر",
  samePart: "الجزء نفسه من الصورة في النسختين.",
  clearAlt: "جزء من الصورة، والكتابة فيه واضحة",
  lowerAlt: "الجزء نفسه، والكتابة فيه أقل وضوحًا",
  back: (size: string) => `العودة إلى نسخة ${ltr(size)}`,
  downloadLower: (size: string) => `تنزيل النسخة الأقل وضوحًا، ${ltr(size)}`,
  tooLarge: "الملف أكبر من الحجم المسموح",
  limitIs: "حد هذه الأداة على هذا الجهاز",
  notCollege: "هذا حد الأداة، وليس حد موقع الكلية.",
  firstFix: "الحل الأول:",
  reduceFirst:
    "تصغير أبعاد الصورة من البرنامج أو التطبيق الذي أنشأها، ثم اختيارها من جديد.",
  chooseOther: "اختيار صورة أخرى",
  notCompressed: "لم تُضغط الصورة، والملف الأصلي لم يتغيّر.",
};

export type CompressText = typeof ar;

const bubblesEn = (count: number) =>
  count === 1 ? "1 bubble" : `${count} bubbles`;

const en: CompressText = {
  size: "Target size",
  under: "Under",
  otherSize: "Other size",
  images: "Images",
  image: "Image",
  choose: "Choose images",
  drop: "Drop images here",
  compress: "Compress image",
  change: "Change image",
  eachBubble: "Each bubble is 1% of the image size.",
  targetIs: (count) =>
    count === 0
      ? "The target is less than one bubble."
      : `The target is ${bubblesEn(count)}.`,
  alreadyUnder: "The image is already under the target size.",
  working: "Compressing the image",
  progress: (percent) => `${percent}% complete`,
  keepOpen: "Keep this page open until it finishes.",
  cancel: "Cancel",
  before: "Before",
  after: "After",
  done: "The image is ready",
  met: (size) => `Under ${size}, as requested`,
  left: ({ left, smallerBy, underOne }) => {
    if (underOne) {
      return "Less than 1% of the image size is left, shown as one bubble.";
    }
    if (smallerBy === 0) return "The image is less than 1% smaller.";
    return `${left} of 100 bubbles left: the image is ${smallerBy}% smaller.`;
  },
  download: "Download image",
  downloadSize: (size) => `Download image, ${size}`,
  another: "Compress another image",
  unchanged: "The original file has not changed.",
  missed: "The image is smaller, but still over the target",
  wanted: (size) => `Target: under ${size}`,
  missedWhy: ({ left, over, underOne }) => {
    const wanted = left - over;
    const share = underOne
      ? "Less than 1% of the image size is left, but it is still over the target."
      : `${bubblesEn(left)} left, and the target is ${wanted === 0 ? "less than one" : wanted}.`;
    return `${share} Going smaller may make the writing unreadable.`;
  },
  goSmaller: "Make it smaller, with less clarity",
  lower: "This version is less clear",
  lowerWarning: "Small writing may be hard to read.",
  lowerAdvice: "Check the preview before you download.",
  current: "Current",
  smaller: "Smaller",
  samePart: "The same part of the image in both versions.",
  clearAlt: "Part of the image, with clear writing",
  lowerAlt: "The same part, with less clear writing",
  back: (size) => `Back to the ${size} version`,
  downloadLower: (size) => `Download the less clear version, ${size}`,
  tooLarge: "The file is larger than the allowed size",
  limitIs: "The limit of this tool on this device is",
  notCollege: "This is the tool's limit, not the college's.",
  firstFix: "First fix:",
  reduceFirst:
    "reduce the image dimensions in the app that created it, then choose it again.",
  chooseOther: "Choose another image",
  notCompressed:
    "The image was not compressed, and the original has not changed.",
};

export const compressText: Localized<CompressText> = { ar, en };
