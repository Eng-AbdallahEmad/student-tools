import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import type { LossPlaces, Problem } from "./files";

/** "صفحة واحدة", "صفحتان", "8 صفحات", "12 صفحة". */
function countAr(
  count: number,
  [one, two, few, many]: [string, string, string, string],
) {
  if (count === 1) return one;
  if (count === 2) return two;
  const lastTwo = count % 100;
  return `${count} ${lastTwo >= 3 && lastTwo <= 10 ? few : lastTwo >= 11 ? many : one.split(" ")[0]}`;
}
const pagesAr = (count: number) =>
  countAr(count, ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"]);
/** After a noun: "دمج ملفين", "دمج 3 ملفات", "دمج 11 ملفًا". */
const filesAr = (count: number) =>
  countAr(count, ["ملف واحد", "ملفين", "ملفات", "ملفًا"]);
const pagesEn = (count: number) => (count === 1 ? "1 page" : `${count} pages`);
const filesEn = (count: number) => (count === 1 ? "1 file" : `${count} files`);

interface ProblemText {
  title: string;
  text: string;
}

const stoppedAr = {
  title: "توقف العمل على الملف",
  text: "قد يكون الملف أكبر مما يتحمله هذا الجهاز. قد يفيد إغلاق التطبيقات الأخرى.",
};
const problemsAr: Record<Problem, ProblemText> = {
  empty: {
    title: "الملف فارغ",
    text: "حجم الملف صفر، وربما لم يكتمل تنزيله. قد يفيد تنزيله أو نقله من جديد.",
  },
  "not-pdf": {
    title: "هذا ليس ملف PDF",
    text: "تقبل هذه الأداة ملفات PDF فقط. ملفات Word وPowerPoint يمكن حفظها بصيغة PDF من البرنامج نفسه.",
  },
  password: {
    title: "الملف محمي بكلمة مرور",
    text: "لا تزيل هذه الأداة الحماية. يمكن إزالتها من البرنامج الذي أنشأ الملف، ثم اختيار الملف من جديد.",
  },
  damaged: {
    title: "تعذّر فتح الملف",
    text: "قد يكون الملف تالفًا أو غير مكتمل. قد يفيد تنزيله أو نقله من جديد.",
  },
  "too-large": {
    title: "الملف أكبر من الحجم المسموح",
    text: "هذا حد الأداة، وليس حد موقع الكلية.",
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
    text: "يحتاج بدء العمل إلى اتصال بالإنترنت، لتحميل الأداة فقط. لا يُرفع الملف.",
  },
  decoder: stoppedAr,
  stuck: stoppedAr,
  failed: stoppedAr,
};

const lossesAr: Record<keyof LossPlaces, string> = {
  signature: "يفقد التوقيع الرقمي صلاحيته.",
  form: "تصبح حقول النماذج ثابتة. يبقى المكتوب فيها، ولا يمكن تعديله.",
  bookmarks: "لا تنتقل العلامات المرجعية، وهي قائمة العناوين الجانبية.",
};

const ar = {
  files: "ملفات PDF",
  choose: "اختيار ملفات PDF",
  drop: "إفلات ملفات PDF هنا",
  order: "ترتيب الملفات",
  pages: pagesAr,
  checking: "جارٍ فتح الملف",
  checkingAll: "جارٍ فتح الملفات",
  merge: (count: number) => `دمج ${filesAr(count)}`,
  needsTwo: "يحتاج الدمج إلى ملفين على الأقل.",
  add: "إضافة ملفات",
  chooseOther: "اختيار ملفات أخرى",
  removed: "حُذف:",
  refused: "ملفات لا يمكن دمجها",
  noneUsable: "لا يمكن دمج أي ملف",
  dropRefused: "إخفاء",
  dropRefusedName: (name: string) => `إخفاء ${name}`,
  tryAgain: "المحاولة من جديد",
  tryAgainName: (name: string) => `المحاولة من جديد: ${name}`,
  limitIs: (size: string) => `حد هذه الأداة ${ltr(size)}.`,
  overBytes: (size: string, limit: string) =>
    `حجم الملفات معًا ${ltr(size)}، وحد هذه الأداة ${ltr(limit)}. يمكن حذف ملف من القائمة، أو الدمج على مرتين.`,
  overPages: (count: number, limit: number) =>
    `عدد الصفحات ${count}، وحد هذه الأداة ${limit}. يمكن حذف ملف من القائمة، أو الدمج على مرتين.`,
  willChange: "ما سيتغيّر في الملف الجديد",
  hasChanged: "ما تغيّر في الملف الجديد",
  losses: lossesAr,
  /** Which files a loss is about, by the numbers in the list. */
  inFiles: (places: string, count: number) =>
    count === 1 ? `الملف رقم ${ltr(places)}.` : `الملفات ${ltr(places)}.`,
  working: "جارٍ إنشاء الملف",
  progress: (percent: number) => `اكتمل ${ltr(`${percent}%`)}`,
  keepOpen: "يجب أن تبقى الصفحة مفتوحة حتى يكتمل الملف.",
  cancel: "إلغاء",
  notMade: "لم يُنشأ الملف الجديد، والملفات الأصلية لم تتغيّر.",
  done: "الملف جاهز",
  pageCount: "الصفحات",
  size: "الحجم",
  download: "تنزيل الملف",
  again: "تغيير الترتيب",
  another: "دمج ملفات أخرى",
  contents: "محتوى الملف بالترتيب",
  unchanged: "الملفات الأصلية لم تتغيّر.",
  sizeNow: (count: number, size: string) =>
    `${pagesAr(count)}، والحجم ${ltr(size)}.`,
  backToFiles: "العودة إلى الملفات",
  backToEarlier: "العودة إلى النتيجة السابقة",
  problems: problemsAr,
};

export type MergeText = typeof ar;

const stoppedEn = {
  title: "The work on the file stopped",
  text: "The file may be more than this device can handle. Closing other apps may help.",
};

const en: MergeText = {
  files: "PDF files",
  choose: "Choose PDF files",
  drop: "Drop PDF files here",
  order: "Order of the files",
  pages: pagesEn,
  checking: "Opening the file",
  checkingAll: "Opening the files",
  merge: (count) => `Merge ${filesEn(count)}`,
  needsTwo: "Merging needs at least two files.",
  add: "Add files",
  chooseOther: "Choose other files",
  removed: "Removed:",
  refused: "Files that cannot be merged",
  noneUsable: "None of the files can be merged",
  dropRefused: "Hide",
  dropRefusedName: (name) => `Hide ${name}`,
  tryAgain: "Try again",
  tryAgainName: (name) => `Try again: ${name}`,
  limitIs: (size) => `The limit of this tool is ${size}.`,
  overBytes: (size, limit) =>
    `The files are ${size} together, and the limit of this tool is ${limit}. You can remove a file from the list, or merge in two rounds.`,
  overPages: (count, limit) =>
    `There are ${count} pages, and the limit of this tool is ${limit}. You can remove a file from the list, or merge in two rounds.`,
  willChange: "What will change in the new file",
  hasChanged: "What changed in the new file",
  losses: {
    signature: "The digital signature is no longer valid.",
    form: "Form fields become fixed. What was typed in them stays, but nobody can change it.",
    bookmarks:
      "Bookmarks, the list of headings at the side, are not carried over.",
  },
  inFiles: (places, count) =>
    count === 1 ? `File ${places}.` : `Files ${places}.`,
  working: "Creating the file",
  progress: (percent) => `${percent}% complete`,
  keepOpen: "Keep this page open until the file is complete.",
  cancel: "Cancel",
  notMade:
    "The new file was not made, and the original files have not changed.",
  done: "The file is ready",
  pageCount: "Pages",
  size: "Size",
  download: "Download file",
  again: "Change the order",
  another: "Merge other files",
  contents: "Contents, in order",
  unchanged: "The original files have not changed.",
  sizeNow: (count, size) => `${pagesEn(count)}, ${size}.`,
  backToFiles: "Back to the files",
  backToEarlier: "Back to the earlier result",
  problems: {
    empty: {
      title: "The file is empty",
      text: "Its size is zero. The download may not have finished. Downloading or copying it again may help.",
    },
    "not-pdf": {
      title: "This is not a PDF file",
      text: "This tool accepts only PDF files. Word and PowerPoint can save their files as PDF.",
    },
    password: {
      title: "The file is protected with a password",
      text: "This tool does not remove the protection. You can remove it in the program that created the file, then choose the file again.",
    },
    damaged: {
      title: "The file could not be opened",
      text: "It may be damaged or incomplete. Downloading or copying it again may help.",
    },
    "too-large": {
      title: "The file is larger than the allowed size",
      text: "This is the tool's limit, not the college's.",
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
      text: "Starting needs an internet connection, only to load the tool. The file is not uploaded.",
    },
    decoder: stoppedEn,
    stuck: stoppedEn,
    failed: stoppedEn,
  },
};

export const mergeText: Localized<MergeText> = { ar, en };
