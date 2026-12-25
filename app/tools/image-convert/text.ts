import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import type { ImageType } from "../shared/image-info";
import { imageText } from "../shared/image-text";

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
  { heic: true },
);

const aboutAr: Record<ImageType, string> = {
  jpg: "تفتح على كل الأجهزة تقريبًا. الخلفية الشفافة تصبح بيضاء.",
  png: "تحتفظ بالخلفية الشفافة. حجم الصور الفوتوغرافية يصبح أكبر.",
  webp: "حجمها أصغر غالبًا، لكن بعض المواقع لا تقبلها.",
};

const ar = {
  ...common.ar,
  change: common.ar.chooseOther,
  changeSeveral: common.ar.otherImages,
  again: "اختيار صيغة أخرى",
  question: "الصيغة المطلوبة",
  about: aboutAr,
  asWanted: "بالصيغة المطلوبة",
  fileSize: (before: string, after: string) =>
    `حجم الملف الآن ${ltr(after)} بدلًا من ${ltr(before)}.`,
  whitened: "الخلفية الشفافة أصبحت بيضاء، لأن JPG لا يدعم الشفافية.",
  renamed: "الصورة لم تتغيّر. كان اسم الملف فقط غير صحيح.",
  instead: (wanted: string, type: string) =>
    `هذا المتصفح لا يحفظ ${wanted}، لذلك حُفظت الصورة بصيغة ${type}.`,
  someInstead: (count: number, wanted: string) =>
    `هذا المتصفح لا يحفظ ${wanted}. عدد الصور التي حُفظت بصيغة أخرى: ${count}`,
  same: (type: string) => `الصورة بصيغة ${type} بالفعل`,
  sameWhy: "لا تحتاج إلى تحويل. يمكن استخدام الملف الأصلي كما هو.",
  rowSame: (type: string) => `بصيغة ${type} بالفعل، لذلك بقيت كما هي.`,
  decoder: "يستخدم فتح صور HEIC مكتبة libheif، برخصة LGPL.",
  license: "الرخصة",
};

export type ConvertText = typeof ar;

const en: ConvertText = {
  ...common.en,
  change: common.en.chooseOther,
  changeSeveral: common.en.otherImages,
  again: "Choose another format",
  question: "New format",
  about: {
    jpg: "Opens on almost every device. A transparent background becomes white.",
    png: "Keeps a transparent background. Photos become larger files.",
    webp: "Often smaller, but some websites do not accept it.",
  },
  asWanted: "The format you asked for",
  fileSize: (before, after) =>
    `The file size is now ${after} instead of ${before}.`,
  whitened:
    "The transparent background is now white, because JPG cannot keep it.",
  renamed: "The image has not changed. Only the file name was wrong.",
  instead: (wanted, type) =>
    `This browser cannot save ${wanted}, so the image was saved as ${type}.`,
  someInstead: (count, wanted) =>
    `This browser cannot save ${wanted}. Images saved in another format: ${count}`,
  same: (type) => `The image is already a ${type}`,
  sameWhy: "It needs no conversion. You can use the original file as it is.",
  rowSame: (type) => `It is already a ${type}, so it was kept as it is.`,
  decoder: "HEIC photos are opened with libheif, under the LGPL license.",
  license: "License",
};

export const convertText: Localized<ConvertText> = { ar, en };
