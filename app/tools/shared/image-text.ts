import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import type { Problem } from "./image-file";

// The words that every image tool needs. A tool gives the name of its action,
// and adds its own texts.

/** How a tool is named inside sentences. */
export interface ArabicAction {
  /** Before "الصورة": "ضغط". */
  verb: string;
  /** Alone: "الضغط". */
  noun: string;
  /** After "لا يمكن": "ضغطها". */
  onIt: string;
  /** Before "الصورة" or "أي صورة": "لم تُضغط". */
  notDone: string;
  /** Alone, in a row: "لم تُضغط". */
  rowNotDone: string;
}

export interface EnglishAction {
  /** "Compress". */
  verb: string;
  /** "Compressing". */
  ing: string;
  /** "compression". */
  noun: string;
  /** "compressed". */
  done: string;
}

/** What happened, why, and what helps. */
interface ProblemText {
  title: string;
  text: string;
}

export const dimensionsAr = (width: number, height: number) =>
  ltr(`${width}×${height}`);

/** After a preposition or a noun: "ضغط صورتين", "ضغط 5 صور", "ضغط 12 صورة". */
export function imagesAr(count: number): string {
  if (count === 1) return "صورة واحدة";
  if (count === 2) return "صورتين";
  const lastTwo = count % 100;
  return `${count} ${lastTwo >= 3 && lastTwo <= 10 ? "صور" : "صورة"}`;
}

export const imagesEn = (count: number) =>
  count === 1 ? "1 image" : `${count} images`;

function arabic({ verb, noun, onIt, notDone, rowNotDone }: ArabicAction) {
  const stopped = {
    title: `توقف ${noun}`,
    text: "قد تكون الصورة أكبر مما يتحمله هذا الجهاز. قد يفيد إغلاق التطبيقات الأخرى.",
  };
  const problems: Record<Problem, ProblemText> = {
    empty: {
      title: "الملف فارغ",
      text: "حجم الملف صفر، وربما لم يكتمل تنزيله. قد يفيد تنزيله أو نقله من جديد.",
    },
    "wrong-type": {
      title: "هذا النوع من الملفات غير مدعوم",
      text: "تقبل هذه الأداة صور HEIC وJPG وPNG وWebP.",
    },
    animated: {
      title: "الصورة متحركة",
      text: `${verb} هذه الصورة يوقف حركتها، لذلك لا تقبلها الأداة.`,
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
      text: `يحتاج بدء ${noun} إلى اتصال بالإنترنت، لتحميل الأداة فقط. لا تُرفع الصورة.`,
    },
    decoder: {
      title: "لم يكتمل تحميل الأداة",
      text: "يحتاج فتح صور HEIC إلى جزء إضافي من الأداة، ولم يصل هذا الجزء. قد يفيد اتصال أفضل بالإنترنت. لا تُرفع الصورة.",
    },
    stuck: stopped,
    failed: stopped,
  };
  return {
    images: "الصور",
    image: "الصورة",
    choose: "اختيار الصور",
    drop: "إفلات الصور هنا",
    change: "تغيير الصورة",
    chooseOther: "اختيار صورة أخرى",
    run: `${verb} الصورة`,
    working: `جارٍ ${verb} الصورة`,
    progress: (percent: number) => `اكتمل ${ltr(`${percent}%`)}`,
    keepOpen: `يجب أن تبقى الصفحة مفتوحة حتى ينتهي ${noun}.`,
    cancel: "إلغاء",
    before: "قبل",
    after: "بعد",
    done: "الصورة جاهزة",
    fileSize: (before: string, after: string) =>
      `حجم الملف الآن ${ltr(after)} بدلًا من ${ltr(before)}.`,
    sizeNow: (size: string) => `الحجم الآن ${ltr(size)}.`,
    newType: (from: string, to: string) => `تغيّر النوع من ${from} إلى ${to}.`,
    newDimensions: (now: [number, number], before: [number, number]) =>
      `الأبعاد الآن ${dimensionsAr(...now)} بدلًا من ${dimensionsAr(...before)}.`,
    savedAs: (now: [number, number], wanted: [number, number]) =>
      `حُفظت بأبعاد ${dimensionsAr(...now)} بدلًا من ${dimensionsAr(...wanted)}. لا يمكن للأداة حفظ بكسلات أكثر.`,
    whitened: "الخلفية الشفافة أصبحت بيضاء، لأن JPG لا يدعم الشفافية.",
    download: "تنزيل الصورة",
    downloadSize: (size: string) => `تنزيل الصورة، ${ltr(size)}`,
    another: `${verb} صورة أخرى`,
    unchanged: "الملف الأصلي لم يتغيّر.",
    back: (size: string) => `العودة إلى نسخة ${ltr(size)}`,
    tooLarge: "الملف أكبر من الحجم المسموح",
    tooManyPixels: "أبعاد الصورة أكبر من المسموح",
    dimensionsAre: (width: number, height: number, megapixels: string) =>
      `أبعاد الصورة ${dimensionsAr(width, height)}، أي ${ltr(megapixels)} ميجابكسل.`,
    megapixels: (count: string) => `${ltr(count)} ميجابكسل`,
    heicToJpg: "صور HEIC تُحفظ بصيغة JPG.",
    decoder: "يستخدم فتح صور HEIC مكتبة libheif، برخصة LGPL.",
    license: "الرخصة",
    limitIs: "حد هذه الأداة",
    notCollege: "هذا حد الأداة، وليس حد موقع الكلية.",
    firstFix: "الحل الأول:",
    reduceFirst:
      "تصغير أبعاد الصورة من البرنامج أو التطبيق الذي أنشأها، ثم اختيارها من جديد.",
    notMade: `${notDone} الصورة، والملف الأصلي لم يتغيّر.`,
    tryAgain: "المحاولة من جديد",
    currentKept: "النسخة الحالية محفوظة كما هي.",
    problems,

    // Several images.
    runSeveral: (count: number) => `${verb} ${imagesAr(count)}`,
    changeSeveral: "تغيير الصور",
    inTotal: (count: number, size: string) =>
      `عدد الصور ${count}، وحجمها معًا ${ltr(size)}`,
    refused: (count: number) =>
      count === 1
        ? `صورة واحدة لا يمكن ${onIt}. السبب في القائمة.`
        : `عدد الصور التي لا يمكن ${onIt}: ${count}. السبب في القائمة.`,
    otherImages: "اختيار صور أخرى",
    workingSeveral: `جارٍ ${verb} الصور`,
    imageOf: (position: number, total: number) =>
      `الصورة ${position} من ${total}`,
    cancelKeeps: "عند الإلغاء تبقى الصور الجاهزة.",
    allReady: (count: number) => {
      if (count === 2) return "الصورتان جاهزتان";
      return `الصور جاهزة، وعددها ${count}`;
    },
    readyOf: (ready: number, total: number) =>
      `الصور الجاهزة: ${ready} من ${total}`,
    noneReady: `${notDone} أي صورة`,
    noneToDownload: "لا يوجد ملف للتنزيل. يمكن استخدام الملفات الأصلية كما هي.",
    downloadZip: (count: number) => `تنزيل ${imagesAr(count)} في ملف ZIP`,
    makingZip: "جارٍ تجهيز ملف ZIP",
    zipFailed: "تعذّر تجهيز ملف ZIP. يمكن تنزيل كل صورة من القائمة.",
    zipHasOriginals: "يضم ملف ZIP أيضًا الصور التي بقيت كما هي.",
    runRest: (count: number) =>
      count === 1
        ? `${verb} الصورة الباقية`
        : `${verb} الصور الباقية (${count})`,
    anotherSeveral: `${verb} صور أخرى`,
    backToEarlier: "العودة إلى النتيجة السابقة",
    unchangedSeveral: "الملفات الأصلية لم تتغيّر.",
    rowWaiting: "في الانتظار",
    rowWorking: `جارٍ ${noun}`,
    rowNotDone,
    rowFrom: (size: string) => `من ${ltr(size)}`,
    rowTo: (size: string) => `إلى ${ltr(size)}`,
    rowDimensions: (now: [number, number]) =>
      `الأبعاد الآن ${dimensionsAr(...now)}.`,
    rowDownload: "تنزيل",
    rowDownloadName: (name: string) => `تنزيل ${name}`,
  };
}

export type ImageText = ReturnType<typeof arabic>;

function english({ verb, ing, noun, done }: EnglishAction): ImageText {
  const stopped = {
    title: `The ${noun} stopped`,
    text: "The image may be more than this device can handle. Closing other apps may help.",
  };
  return {
    images: "Images",
    image: "Image",
    choose: "Choose images",
    drop: "Drop images here",
    change: "Change image",
    chooseOther: "Choose another image",
    run: `${verb} image`,
    working: `${ing} the image`,
    progress: (percent) => `${percent}% complete`,
    keepOpen: "Keep this page open until it finishes.",
    cancel: "Cancel",
    before: "Before",
    after: "After",
    done: "The image is ready",
    fileSize: (before, after) =>
      `The file size is now ${after} instead of ${before}.`,
    sizeNow: (size) => `The size is now ${size}.`,
    newType: (from, to) => `The type changed from ${from} to ${to}.`,
    newDimensions: (now, before) =>
      `The dimensions are now ${now.join("×")} instead of ${before.join("×")}.`,
    savedAs: (now, wanted) =>
      `It was saved as ${now.join("×")} instead of ${wanted.join("×")}. The tool cannot save more pixels.`,
    whitened:
      "The transparent background is now white, because JPG cannot keep it.",
    download: "Download image",
    downloadSize: (size) => `Download image, ${size}`,
    another: `${verb} another image`,
    unchanged: "The original file has not changed.",
    back: (size) => `Back to the ${size} version`,
    tooLarge: "The file is larger than the allowed size",
    tooManyPixels: "The image dimensions are larger than allowed",
    dimensionsAre: (width, height, megapixels) =>
      `The image is ${width}×${height}, which is ${megapixels} megapixels.`,
    megapixels: (count) => `${count} megapixels`,
    heicToJpg: "HEIC photos are saved as JPG.",
    decoder: "HEIC photos are opened with libheif, under the LGPL license.",
    license: "License",
    limitIs: "The limit of this tool is",
    notCollege: "This is the tool's limit, not the college's.",
    firstFix: "First fix:",
    reduceFirst:
      "reduce the image dimensions in the app that created it, then choose it again.",
    notMade: `The image was not ${done}, and the original has not changed.`,
    tryAgain: "Try again",
    currentKept: "The current version is still here.",
    problems: {
      empty: {
        title: "The file is empty",
        text: "Its size is zero. The download may not have finished. Downloading or copying it again may help.",
      },
      "wrong-type": {
        title: "This type of file is not supported",
        text: "This tool accepts HEIC, JPG, PNG and WebP images.",
      },
      animated: {
        title: "The image is animated",
        text: `${ing} it would stop the animation, so the tool does not accept it.`,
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
      decoder: {
        title: "The tool did not finish loading",
        text: "HEIC photos need one more part of the tool, and it did not arrive. A better connection may help. The image is not uploaded.",
      },
      stuck: stopped,
      failed: stopped,
    },

    runSeveral: (count) => `${verb} ${imagesEn(count)}`,
    changeSeveral: "Change images",
    inTotal: (count, size) => `${imagesEn(count)}, ${size} in total`,
    refused: (count) =>
      `${imagesEn(count)} cannot be ${done}. The reason is in the list.`,
    otherImages: "Choose other images",
    workingSeveral: `${ing} the images`,
    imageOf: (position, total) => `Image ${position} of ${total}`,
    cancelKeeps: "If you cancel, the finished images stay.",
    allReady: (count) => `${imagesEn(count)} are ready`,
    readyOf: (ready, total) => `Images ready: ${ready} of ${total}`,
    noneReady: `No image was ${done}`,
    noneToDownload:
      "There is nothing to download. You can use the original files as they are.",
    downloadZip: (count) => `Download ${imagesEn(count)} as a ZIP`,
    makingZip: "Preparing the ZIP file",
    zipFailed:
      "The ZIP file could not be made. You can download each image from the list.",
    zipHasOriginals: "The ZIP also has the images that were kept as they are.",
    runRest: (count) =>
      count === 1
        ? `${verb} the remaining image`
        : `${verb} the remaining ${count}`,
    anotherSeveral: `${verb} other images`,
    backToEarlier: "Back to the earlier result",
    unchangedSeveral: "The original files have not changed.",
    rowWaiting: "Waiting",
    rowWorking: ing,
    rowNotDone: `Not ${done}`,
    rowFrom: (size) => `From ${size}`,
    rowTo: (size) => `to ${size}`,
    rowDimensions: (now) => `The dimensions are now ${now.join("×")}.`,
    rowDownload: "Download",
    rowDownloadName: (name) => `Download ${name}`,
  };
}

export const imageText = (
  ar: ArabicAction,
  en: EnglishAction,
): Localized<ImageText> => ({ ar: arabic(ar), en: english(en) });
