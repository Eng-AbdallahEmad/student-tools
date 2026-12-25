import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import { imagesEn, imageText } from "../shared/image-text";
import type { ResultShare } from "../shared/quantity";

function bubblesAr(count: number): string {
  if (count === 1) return "دائرة واحدة";
  if (count === 2) return "دائرتان";
  return count <= 10 ? `${count} دوائر` : `${count} دائرة`;
}

const common = imageText(
  {
    verb: "ضغط",
    noun: "الضغط",
    onIt: "ضغطها",
    notDone: "لم تُضغط",
    rowNotDone: "لم تُضغط",
  },
  {
    verb: "Compress",
    ing: "Compressing",
    noun: "compression",
    done: "compressed",
  },
);

const ar = {
  ...common.ar,
  size: "الحجم المطلوب",
  under: "أقل من",
  otherSize: "حجم آخر",
  typedRange: (min: number, max: number) =>
    `رقم صحيح من ${ltr(String(min))} إلى ${ltr(String(max))}.`,
  quality: "الجودة:",
  qualityNote: "لا يُعرف الحجم إلا بعد الضغط.",
  useQuality: "تحديد الجودة",
  useSize: "تحديد الحجم",
  eachBubble: `كل دائرة ${ltr("1%")} من حجم الصورة.`,
  targetIs: (count: number) =>
    count === 0
      ? "المطلوب أقل من دائرة واحدة."
      : `المطلوب يساوي ${bubblesAr(count)}.`,
  alreadyUnder: "حجم الصورة أقل من الحجم المطلوب بالفعل.",
  met: (size: string) => `أقل من ${ltr(size)}، كما هو مطلوب`,
  atQuality: (percent: number) => `بجودة ${ltr(`${percent}%`)}، كما هو مطلوب`,
  left: ({ left, smallerBy, underOne }: ResultShare) => {
    if (underOne) {
      return `بقي أقل من ${ltr("1%")} من حجم الصورة، وتمثله دائرة واحدة.`;
    }
    if (smallerBy === 0) return `الصورة أصغر بأقل من ${ltr("1%")}.`;
    return `بقيت ${bubblesAr(left)} من 100: الصورة أصغر بنسبة ${ltr(`${smallerBy}%`)}.`;
  },
  missed: "الصورة أصغر، لكنها فوق الحجم المطلوب",
  missedLarger: "الصورة فوق الحجم المطلوب",
  jpgLarger:
    "ملف JPG أكبر من ملف HEIC الأصلي، لأن صور HEIC تحتاج إلى مساحة أقل.",
  wanted: (size: string) => `المطلوب: أقل من ${ltr(size)}`,
  missedWhy: ({ left, over, underOne }: ResultShare) => {
    const wanted = left - over;
    const share = underOne
      ? `بقي أقل من ${ltr("1%")} من حجم الصورة، ولم يصل إلى الحجم المطلوب.`
      : `بقيت ${bubblesAr(left)}، والمطلوب ${wanted === 0 ? "أقل من واحدة" : wanted}.`;
    return `${share} التصغير أكثر من ذلك قد يجعل الكتابة غير مقروءة.`;
  },
  goSmaller: "تصغير أكثر مع وضوح أقل",
  smallest: "هذا أصغر حجم يمكن الوصول إليه هنا.",
  keptUnder: "الصورة أقل من الحجم المطلوب بالفعل",
  keptUnderWhy: "لا تحتاج إلى ضغط. يمكن استخدام الملف الأصلي كما هو.",
  keptLarger: "لم تصبح الصورة أصغر",
  keptLargerWhy: "الصورة مضغوطة من قبل، لذلك بقي الملف الأصلي كما هو.",
  keptTrySize: "قد يفيد تحديد حجم مطلوب، لأنه يصغّر الأبعاد أيضًا.",
  lower: "هذه النسخة أقل وضوحًا",
  lowerWarning: "قد يصعب قراءة الكتابة الصغيرة.",
  lowerAdvice: "يُفضّل التأكد من المعاينة قبل التنزيل.",
  stillOver: (size: string) =>
    `ما زالت فوق الحجم المطلوب: أقل من ${ltr(size)}.`,
  current: "الحالية",
  smaller: "الأصغر",
  samePart: "الجزء نفسه من الصورة في النسختين.",
  clearAlt: "جزء من النسخة الحالية",
  lowerAlt: "الجزء نفسه من النسخة الأصغر، بوضوح أقل",
  noPreview: "تعذّر عرض المعاينة. يُفضّل فتح الصورة بعد التنزيل والتأكد منها.",
  downloadLower: (size: string) => `تنزيل النسخة الأقل وضوحًا، ${ltr(size)}`,
  changeTarget: "تغيير الحجم المطلوب",
  noQuality: "الجودة لا تنطبق على الصور الشفافة.",
  sizeInstead: "لتصغيرها أكثر، يمكن تحديد حجم مطلوب.",

  // Several images.
  forEach: "الحجم المطلوب لكل صورة على حدة.",
  allUnder: "كل الصور أقل من الحجم المطلوب بالفعل",
  noneSmaller: "لم تصبح أي صورة أصغر",
  eachMet: (size: string) => `كل صورة جاهزة أقل من ${ltr(size)}`,
  someOver: (count: number, size: string) =>
    count === 1
      ? `صورة واحدة لم تصل إلى أقل من ${ltr(size)}`
      : `عدد الصور التي لم تصل إلى أقل من ${ltr(size)}: ${count}`,
  leftSeveral: ({ left, smallerBy, underOne }: ResultShare) => {
    if (underOne) {
      return `بقي أقل من ${ltr("1%")} من حجم الصور، وتمثله دائرة واحدة.`;
    }
    if (smallerBy === 0) return `الصور أصغر بأقل من ${ltr("1%")}.`;
    return `بقيت ${bubblesAr(left)} من 100: الصور أصغر بنسبة ${ltr(`${smallerBy}%`)}.`;
  },
  rowOver: "فوق الحجم المطلوب. قد يفيد ضغط هذه الصورة وحدها بوضوح أقل.",
  rowUnder: "أقل من الحجم المطلوب بالفعل، لذلك بقيت كما هي.",
  rowNotSmaller: "لم تصبح أصغر، لذلك بقيت كما هي.",
};

export type CompressText = typeof ar;

const bubblesEn = (count: number) =>
  count === 1 ? "1 bubble" : `${count} bubbles`;

const en: CompressText = {
  ...common.en,
  size: "Target size",
  under: "Under",
  otherSize: "Other size",
  typedRange: (min, max) => `A whole number from ${min} to ${max}.`,
  quality: "Quality:",
  qualityNote: "The size is known only after compressing.",
  useQuality: "Set a quality",
  useSize: "Set a size",
  eachBubble: "Each bubble is 1% of the image size.",
  targetIs: (count) =>
    count === 0
      ? "The target is less than one bubble."
      : `The target is ${bubblesEn(count)}.`,
  alreadyUnder: "The image is already under the target size.",
  met: (size) => `Under ${size}, as requested`,
  atQuality: (percent) => `At ${percent}% quality, as requested`,
  left: ({ left, smallerBy, underOne }) => {
    if (underOne) {
      return "Less than 1% of the image size is left, shown as one bubble.";
    }
    if (smallerBy === 0) return "The image is less than 1% smaller.";
    return `${left} of 100 bubbles left: the image is ${smallerBy}% smaller.`;
  },
  missed: "The image is smaller, but still over the target",
  missedLarger: "The image is over the target",
  jpgLarger:
    "The JPG is larger than the HEIC original, because HEIC takes less space.",
  wanted: (size) => `Target: under ${size}`,
  missedWhy: ({ left, over, underOne }) => {
    const wanted = left - over;
    const share = underOne
      ? "Less than 1% of the image size is left, but it is still over the target."
      : `${bubblesEn(left)} left, and the target is ${wanted === 0 ? "less than one" : wanted}.`;
    return `${share} Going smaller may make the writing unreadable.`;
  },
  goSmaller: "Make it smaller, with less clarity",
  smallest: "This is the smallest size this tool can reach.",
  keptUnder: "The image is already under the target size",
  keptUnderWhy:
    "It needs no compression. You can use the original file as it is.",
  keptLarger: "The image did not get smaller",
  keptLargerWhy: "It is already compressed, so the original file was kept.",
  keptTrySize:
    "Setting a target size may help, because it also reduces the dimensions.",
  lower: "This version is less clear",
  lowerWarning: "Small writing may be hard to read.",
  lowerAdvice: "Check the preview before you download.",
  stillOver: (size) => `It is still over the target: under ${size}.`,
  current: "Current",
  smaller: "Smaller",
  samePart: "The same part of the image in both versions.",
  clearAlt: "Part of the current version",
  lowerAlt: "The same part of the smaller version, less clear",
  noPreview:
    "The preview could not be shown. Open the image after the download to check it.",
  downloadLower: (size) => `Download the less clear version, ${size}`,
  changeTarget: "Change the target size",
  noQuality: "Quality does not apply to transparent images.",
  sizeInstead: "To make them smaller, set a target size.",

  forEach: "The target size is for each image.",
  allUnder: "All images are already under the target size",
  noneSmaller: "No image got smaller",
  eachMet: (size) => `Every finished image is under ${size}`,
  someOver: (count, size) => `${imagesEn(count)} did not get under ${size}`,
  leftSeveral: ({ left, smallerBy, underOne }) => {
    if (underOne) {
      return "Less than 1% of the size is left, shown as one bubble.";
    }
    if (smallerBy === 0) return "The images are less than 1% smaller.";
    return `${left} of 100 bubbles left: the images are ${smallerBy}% smaller.`;
  },
  rowOver:
    "Over the target. Compressing this image on its own, with less clarity, may help.",
  rowUnder: "Already under the target size, so it was kept as it is.",
  rowNotSmaller: "It did not get smaller, so it was kept as it is.",
};

export const compressText: Localized<CompressText> = { ar, en };
