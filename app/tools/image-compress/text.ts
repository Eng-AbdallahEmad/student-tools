import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import type { FileProblem } from "../shared/image-info";
import type { JobErrorCode } from "../shared/job-error";
import type { ResultShare } from "./quantity";

export type Problem = FileProblem | JobErrorCode;

function bubblesAr(count: number): string {
  if (count === 1) return "دائرة واحدة";
  if (count === 2) return "دائرتان";
  return count <= 10 ? `${count} دوائر` : `${count} دائرة`;
}

/** After a preposition or a noun: "ضغط صورتين", "ضغط 5 صور", "ضغط 12 صورة". */
function imagesAr(count: number): string {
  if (count === 1) return "صورة واحدة";
  if (count === 2) return "صورتين";
  const lastTwo = count % 100;
  return `${count} ${lastTwo >= 3 && lastTwo <= 10 ? "صور" : "صورة"}`;
}

/** What happened, why, and what helps. */
interface ProblemText {
  title: string;
  text: string;
}

const pixels = (width: number, height: number) => ltr(`${width}×${height}`);

const problemsAr: Record<Problem, ProblemText> = {
  empty: {
    title: "الملف فارغ",
    text: "حجم الملف صفر، وربما لم يكتمل تنزيله. قد يفيد تنزيله أو نقله من جديد.",
  },
  "wrong-type": {
    title: "هذا النوع من الملفات غير مدعوم",
    text: "تقبل هذه الأداة صور JPG وPNG وWebP. صور HEIC غير مدعومة حاليًا.",
  },
  animated: {
    title: "الصورة متحركة",
    text: "ضغط هذه الصورة يوقف حركتها، لذلك لا تقبلها الأداة.",
  },
  damaged: {
    title: "تعذّر فتح الصورة",
    text: "قد يكون الملف تالفًا أو غير مكتمل. قد يفيد تنزيله أو نقله من جديد.",
  },
  unreadable: {
    title: "تعذّرت قراءة الملف",
    text: "ربما نُقل الملف أو حُذف بعد اختياره. قد يفيد اختياره من جديد.",
  },
  unsupported: {
    title: "هذا المتصفح أقدم من المطلوب",
    text: `تعمل الأداة على Chrome ${ltr("111")} أو Safari ${ltr("16.4")} أو Firefox ${ltr("128")} وما بعدها. قد يفيد تحديث المتصفح.`,
  },
  load: {
    title: "لم يكتمل تحميل الأداة",
    text: "يحتاج بدء الضغط إلى اتصال بالإنترنت، لتحميل الأداة فقط. لا تُرفع الصورة.",
  },
  stuck: {
    title: "توقف الضغط",
    text: "قد تكون الصورة أكبر مما يتحمله هذا الجهاز. قد يفيد إغلاق التطبيقات الأخرى.",
  },
  failed: {
    title: "توقف الضغط",
    text: "قد تكون الصورة أكبر مما يتحمله هذا الجهاز. قد يفيد إغلاق التطبيقات الأخرى.",
  },
};

const ar = {
  size: "الحجم المطلوب",
  under: "أقل من",
  otherSize: "حجم آخر",
  typedRange: (min: number, max: number) =>
    `رقم صحيح من ${ltr(String(min))} إلى ${ltr(String(max))}.`,
  quality: "الجودة:",
  qualityNote: "لا يُعرف الحجم إلا بعد الضغط.",
  useQuality: "تحديد الجودة",
  useSize: "تحديد الحجم",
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
  atQuality: (percent: number) => `بجودة ${ltr(`${percent}%`)}، كما هو مطلوب`,
  sizeNow: (size: string) => `الحجم الآن ${ltr(size)}.`,
  newType: (from: string, to: string) => `تغيّر النوع من ${from} إلى ${to}.`,
  newDimensions: (now: [number, number], before: [number, number]) =>
    `الأبعاد الآن ${pixels(...now)} بدلًا من ${pixels(...before)}.`,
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
  smallest: "هذا أصغر حجم يمكن الوصول إليه هنا.",
  keptUnder: "الصورة أقل من الحجم المطلوب بالفعل",
  keptUnderWhy: "لا تحتاج إلى ضغط. يمكن استخدام الملف الأصلي كما هو.",
  keptLarger: "لم تصبح الصورة أصغر",
  keptLargerWhy: "الصورة مضغوطة من قبل، لذلك بقي الملف الأصلي كما هو.",
  keptTrySize: "قد يفيد تحديد حجم مطلوب، لأنه يصغّر الأبعاد أيضًا.",
  lower: "هذه النسخة أقل وضوحًا",
  lowerWarning: "قد يصعب قراءة الكتابة الصغيرة.",
  lowerAdvice: "يُفضّل التأكد من المعاينة قبل التنزيل.",
  stillOver: (size: string) => `ما زالت فوق الحجم المطلوب: أقل من ${ltr(size)}.`,
  current: "الحالية",
  smaller: "الأصغر",
  samePart: "الجزء نفسه من الصورة في النسختين.",
  clearAlt: "جزء من النسخة الحالية",
  lowerAlt: "الجزء نفسه من النسخة الأصغر، بوضوح أقل",
  noPreview: "تعذّر عرض المعاينة. يُفضّل فتح الصورة بعد التنزيل والتأكد منها.",
  back: (size: string) => `العودة إلى نسخة ${ltr(size)}`,
  downloadLower: (size: string) => `تنزيل النسخة الأقل وضوحًا، ${ltr(size)}`,
  tooLarge: "الملف أكبر من الحجم المسموح",
  tooManyPixels: "أبعاد الصورة أكبر من المسموح",
  dimensionsAre: (width: number, height: number, megapixels: string) =>
    `أبعاد الصورة ${pixels(width, height)}، أي ${ltr(megapixels)} ميجابكسل.`,
  megapixels: (count: string) => `${ltr(count)} ميجابكسل`,
  limitIs: "حد هذه الأداة",
  notCollege: "هذا حد الأداة، وليس حد موقع الكلية.",
  firstFix: "الحل الأول:",
  reduceFirst:
    "تصغير أبعاد الصورة من البرنامج أو التطبيق الذي أنشأها، ثم اختيارها من جديد.",
  chooseOther: "اختيار صورة أخرى",
  notCompressed: "لم تُضغط الصورة، والملف الأصلي لم يتغيّر.",
  tryAgain: "المحاولة من جديد",
  currentKept: "النسخة الحالية محفوظة كما هي.",
  changeTarget: "تغيير الحجم المطلوب",
  noQuality: "الجودة لا تنطبق على الصور الشفافة.",
  sizeInstead: "لتصغيرها أكثر، يمكن تحديد حجم مطلوب.",
  problems: problemsAr,

  // Several images.
  compressSeveral: (count: number) => `ضغط ${imagesAr(count)}`,
  changeSeveral: "تغيير الصور",
  inTotal: (count: number, size: string) =>
    `عدد الصور ${count}، وحجمها معًا ${ltr(size)}`,
  forEach: "الحجم المطلوب لكل صورة على حدة.",
  refused: (count: number) =>
    count === 1
      ? "صورة واحدة لا يمكن ضغطها. السبب في القائمة."
      : `عدد الصور التي لا يمكن ضغطها: ${count}. السبب في القائمة.`,
  otherImages: "اختيار صور أخرى",
  workingSeveral: "جارٍ ضغط الصور",
  imageOf: (position: number, total: number) =>
    `الصورة ${position} من ${total}`,
  cancelKeeps: "عند الإلغاء تبقى الصور الجاهزة.",
  allReady: (count: number) => {
    if (count === 2) return "الصورتان جاهزتان";
    return `الصور جاهزة، وعددها ${count}`;
  },
  readyOf: (ready: number, total: number) =>
    `الصور الجاهزة: ${ready} من ${total}`,
  noneReady: "لم تُضغط أي صورة",
  allUnder: "كل الصور أقل من الحجم المطلوب بالفعل",
  noneSmaller: "لم تصبح أي صورة أصغر",
  noneToDownload: "لا يوجد ملف للتنزيل. يمكن استخدام الملفات الأصلية كما هي.",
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
  downloadZip: (count: number) => `تنزيل ${imagesAr(count)} في ملف ZIP`,
  makingZip: "جارٍ تجهيز ملف ZIP",
  zipFailed: "تعذّر تجهيز ملف ZIP. يمكن تنزيل كل صورة من القائمة.",
  zipHasOriginals: "يضم ملف ZIP أيضًا الصور التي بقيت كما هي.",
  compressRest: (count: number) =>
    count === 1 ? "ضغط الصورة الباقية" : `ضغط الصور الباقية (${count})`,
  anotherSeveral: "ضغط صور أخرى",
  backToEarlier: "العودة إلى النتيجة السابقة",
  unchangedSeveral: "الملفات الأصلية لم تتغيّر.",
  rowWaiting: "في الانتظار",
  rowWorking: "جارٍ الضغط",
  rowNotDone: "لم تُضغط",
  rowFrom: (size: string) => `من ${ltr(size)}`,
  rowTo: (size: string) => `إلى ${ltr(size)}`,
  rowOver: "فوق الحجم المطلوب. قد يفيد ضغط هذه الصورة وحدها بوضوح أقل.",
  rowUnder: "أقل من الحجم المطلوب بالفعل، لذلك بقيت كما هي.",
  rowNotSmaller: "لم تصبح أصغر، لذلك بقيت كما هي.",
  rowDimensions: (now: [number, number]) => `الأبعاد الآن ${pixels(...now)}.`,
  rowDownload: "تنزيل",
  rowDownloadName: (name: string) => `تنزيل ${name}`,
};

export type CompressText = typeof ar;

const imagesEn = (count: number) =>
  count === 1 ? "1 image" : `${count} images`;

const bubblesEn = (count: number) =>
  count === 1 ? "1 bubble" : `${count} bubbles`;

const problemsEn: Record<Problem, ProblemText> = {
  empty: {
    title: "The file is empty",
    text: "Its size is zero. The download may not have finished. Downloading or copying it again may help.",
  },
  "wrong-type": {
    title: "This type of file is not supported",
    text: "This tool accepts JPG, PNG and WebP images. HEIC photos are not supported yet.",
  },
  animated: {
    title: "The image is animated",
    text: "Compressing it would stop the animation, so the tool does not accept it.",
  },
  damaged: {
    title: "The image could not be opened",
    text: "The file may be damaged or incomplete. Downloading or copying it again may help.",
  },
  unreadable: {
    title: "The file could not be read",
    text: "It may have been moved or deleted after you chose it. Choosing it again may help.",
  },
  unsupported: {
    title: "This browser is too old",
    text: "The tool works in Chrome 111, Safari 16.4, Firefox 128 and later. Updating the browser may help.",
  },
  load: {
    title: "The tool did not finish loading",
    text: "Starting needs an internet connection, only to load the tool. The image is not uploaded.",
  },
  stuck: {
    title: "The compression stopped",
    text: "The image may be more than this device can handle. Closing other apps may help.",
  },
  failed: {
    title: "The compression stopped",
    text: "The image may be more than this device can handle. Closing other apps may help.",
  },
};

const en: CompressText = {
  size: "Target size",
  under: "Under",
  otherSize: "Other size",
  typedRange: (min, max) => `A whole number from ${min} to ${max}.`,
  quality: "Quality:",
  qualityNote: "The size is known only after compressing.",
  useQuality: "Set a quality",
  useSize: "Set a size",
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
  atQuality: (percent) => `At ${percent}% quality, as requested`,
  sizeNow: (size) => `The size is now ${size}.`,
  newType: (from, to) => `The type changed from ${from} to ${to}.`,
  newDimensions: (now, before) =>
    `The dimensions are now ${now.join("×")} instead of ${before.join("×")}.`,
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
  smallest: "This is the smallest size this tool can reach.",
  keptUnder: "The image is already under the target size",
  keptUnderWhy: "It needs no compression. You can use the original file as it is.",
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
  back: (size) => `Back to the ${size} version`,
  downloadLower: (size) => `Download the less clear version, ${size}`,
  tooLarge: "The file is larger than the allowed size",
  tooManyPixels: "The image dimensions are larger than allowed",
  dimensionsAre: (width, height, megapixels) =>
    `The image is ${width}×${height}, which is ${megapixels} megapixels.`,
  megapixels: (count) => `${count} megapixels`,
  limitIs: "The limit of this tool is",
  notCollege: "This is the tool's limit, not the college's.",
  firstFix: "First fix:",
  reduceFirst:
    "reduce the image dimensions in the app that created it, then choose it again.",
  chooseOther: "Choose another image",
  notCompressed:
    "The image was not compressed, and the original has not changed.",
  tryAgain: "Try again",
  currentKept: "The current version is still here.",
  changeTarget: "Change the target size",
  noQuality: "Quality does not apply to transparent images.",
  sizeInstead: "To make them smaller, set a target size.",
  problems: problemsEn,

  compressSeveral: (count) => `Compress ${imagesEn(count)}`,
  changeSeveral: "Change images",
  inTotal: (count, size) => `${imagesEn(count)}, ${size} in total`,
  forEach: "The target size is for each image.",
  refused: (count) =>
    `${imagesEn(count)} cannot be compressed. The reason is in the list.`,
  otherImages: "Choose other images",
  workingSeveral: "Compressing the images",
  imageOf: (position, total) => `Image ${position} of ${total}`,
  cancelKeeps: "If you cancel, the finished images stay.",
  allReady: (count) => `${imagesEn(count)} are ready`,
  readyOf: (ready, total) => `Images ready: ${ready} of ${total}`,
  noneReady: "No image was compressed",
  allUnder: "All images are already under the target size",
  noneSmaller: "No image got smaller",
  noneToDownload:
    "There is nothing to download. You can use the original files as they are.",
  eachMet: (size) => `Every finished image is under ${size}`,
  someOver: (count, size) => `${imagesEn(count)} did not get under ${size}`,
  leftSeveral: ({ left, smallerBy, underOne }) => {
    if (underOne) {
      return "Less than 1% of the size is left, shown as one bubble.";
    }
    if (smallerBy === 0) return "The images are less than 1% smaller.";
    return `${left} of 100 bubbles left: the images are ${smallerBy}% smaller.`;
  },
  downloadZip: (count) => `Download ${imagesEn(count)} as a ZIP`,
  makingZip: "Preparing the ZIP file",
  zipFailed:
    "The ZIP file could not be made. You can download each image from the list.",
  zipHasOriginals: "The ZIP also has the images that were kept as they are.",
  compressRest: (count) =>
    count === 1 ? "Compress the remaining image" : `Compress the remaining ${count}`,
  anotherSeveral: "Compress other images",
  backToEarlier: "Back to the earlier result",
  unchangedSeveral: "The original files have not changed.",
  rowWaiting: "Waiting",
  rowWorking: "Compressing",
  rowNotDone: "Not compressed",
  rowFrom: (size) => `From ${size}`,
  rowTo: (size) => `to ${size}`,
  rowOver:
    "Over the target. Compressing this image on its own, with less clarity, may help.",
  rowUnder: "Already under the target size, so it was kept as it is.",
  rowNotSmaller: "It did not get smaller, so it was kept as it is.",
  rowDimensions: (now) => `The dimensions are now ${now.join("×")}.`,
  rowDownload: "Download",
  rowDownloadName: (name) => `Download ${name}`,
};

export const compressText: Localized<CompressText> = { ar, en };
