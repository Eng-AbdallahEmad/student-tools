import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import { imagesAr, imagesEn, imageText } from "../shared/image-text";
import type { PageChoice, QualityChoice } from "./plan";

const common = imageText(
  {
    verb: "تحويل",
    noun: "التحويل",
    onIt: "تحويلها",
    notDone: "لم تُحوّل",
    rowNotDone: "لم تُحوّل",
  },
  {
    verb: "Convert",
    ing: "Converting",
    noun: "conversion",
    done: "converted",
  },
);

const pageNamesAr: Record<PageChoice, string> = {
  "a4-margins": "A4 بهوامش",
  a4: "A4 دون هوامش",
  image: "بمقاس الصورة",
};
const aboutPageAr: Record<PageChoice, string> = {
  "a4-margins": "مناسب للطباعة. الصورة العريضة تأخذ صفحة عريضة.",
  a4: "تملأ الصورة أكبر مساحة من الصفحة. قد تقص بعض الطابعات الحواف.",
  image: "كل صفحة بشكل صورتها، دون مساحة بيضاء.",
};
const qualityNamesAr: Record<QualityChoice, string> = {
  clear: "أوضح",
  small: "ملف أصغر",
};
const aboutQualityAr = (quality: QualityChoice, size: string) =>
  quality === "clear"
    ? `للقراءة والطباعة. ${ltr(size)} أو أقل لمعظم الصور.`
    : `${ltr(size)} أو أقل لمعظم الصور. قد تقل حدة الكتابة الصغيرة.`;

const ar = {
  ...common.ar,
  credits: "ملف PDF تكتبه مكتبة pdf-lib، برخصة MIT.",
  page: "شكل الصفحة",
  pageNames: pageNamesAr,
  aboutPage: aboutPageAr,
  quality: "الوضوح والحجم",
  qualityNames: qualityNamesAr,
  aboutQuality: aboutQualityAr,
  order: "الصور وترتيبها",
  make: (count: number) => `إنشاء PDF من ${imagesAr(count)}`,
  add: "إضافة صور",
  byName: "الترتيب حسب الاسم",
  turn: (name: string) => `تدوير إلى اليمين: ${name}`,
  removed: "حُذفت:",
  orderChanged: "تغيّر ترتيب الصور.",
  refusedTitle: "صور لا يمكن استخدامها",
  noneUsable: "لا يمكن استخدام أي صورة",
  dropRefused: "إخفاء",
  dropRefusedName: (name: string) => `إخفاء ${name}`,
  tryAgainName: (name: string) => `المحاولة من جديد: ${name}`,
  noImages: "لا توجد صور في الملف الجديد.",
  checkingAll: "جارٍ فتح الصور",
  notSmaller:
    "لم يصبح الملف أصغر. وصلت الصور إلى أصغر حجم تبقى فيه الكتابة واضحة.",
  tooMany: (count: number, limit: number) =>
    `عدد الصور ${count}، وحد هذه الأداة ${limit}. يمكن حذف بعضها، أو إنشاء ملفين.`,
  making: "جارٍ إنشاء ملف PDF",
  writing: "جارٍ جمع الصفحات",
  keepOpenPdf: "يجب أن تبقى الصفحة مفتوحة حتى يكتمل الملف.",
  notMadePdf: "لم يُنشأ ملف PDF، والصور الأصلية لم تتغيّر.",
  backToImages: "العودة إلى الصور",
  ready: "ملف PDF جاهز",
  pageCount: "الصفحات",
  size: "الحجم",
  downloadPdf: "تنزيل ملف PDF",
  makeSmaller: "إنشاء ملف أصغر",
  makeClearer: "إنشاء ملف أوضح",
  again: "تغيير الصور أو الصفحات",
  another: "اختيار صور أخرى",
  unchangedImages: "الصور الأصلية لم تتغيّر.",
  pdfNow: (count: number, size: string) =>
    `عدد الصفحات ${count}، والحجم ${ltr(size)}.`,
};

export type PdfText = typeof ar;

const en: PdfText = {
  ...common.en,
  credits: "The PDF is written with pdf-lib, under the MIT license.",
  page: "Page",
  pageNames: {
    "a4-margins": "A4 with margins",
    a4: "A4, no margins",
    image: "Same as image",
  },
  aboutPage: {
    "a4-margins": "Good for printing. A wide image gets a wide page.",
    a4: "The image fills as much of the page as it can. Some printers cut off the edges.",
    image: "Each page has the shape of its image, with no white space.",
  },
  quality: "Clarity and size",
  qualityNames: { clear: "Clearer", small: "Smaller file" },
  aboutQuality: (quality, size) =>
    quality === "clear"
      ? `For reading and printing. ${size} or less for most images.`
      : `${size} or less for most images. Small writing may be less sharp.`,
  order: "Images and their order",
  make: (count) => `Create a PDF from ${imagesEn(count)}`,
  add: "Add images",
  byName: "Order by name",
  turn: (name) => `Turn right: ${name}`,
  removed: "Removed:",
  orderChanged: "The order of the images changed.",
  refusedTitle: "Images that cannot be used",
  noneUsable: "None of the images can be used",
  dropRefused: "Hide",
  dropRefusedName: (name) => `Hide ${name}`,
  tryAgainName: (name) => `Try again: ${name}`,
  noImages: "The new file has no images.",
  checkingAll: "Opening the images",
  notSmaller:
    "The file did not get smaller. The images are as small as they can be with readable writing.",
  tooMany: (count, limit) =>
    `There are ${count} images, and the limit of this tool is ${limit}. You can remove some, or create two files.`,
  making: "Creating the PDF",
  writing: "Putting the pages together",
  keepOpenPdf: "Keep this page open until the file is complete.",
  notMadePdf: "The PDF was not made, and the original images have not changed.",
  backToImages: "Back to the images",
  ready: "The PDF is ready",
  pageCount: "Pages",
  size: "Size",
  downloadPdf: "Download PDF",
  makeSmaller: "Create a smaller file",
  makeClearer: "Create a clearer file",
  again: "Change the images or pages",
  another: "Choose other images",
  unchangedImages: "The original images have not changed.",
  pdfNow: (count, size) => `Pages: ${count}. Size: ${size}.`,
};

export const pdfText: Localized<PdfText> = { ar, en };
