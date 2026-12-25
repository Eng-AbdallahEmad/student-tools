import type { Tool } from "../types";

export const imageConvert: Tool = {
  slug: "image-convert",
  category: "image",
  status: "live",
  text: {
    ar: {
      name: "تحويل صيغة الصور",
      description:
        "تحويل صور HEIC وJPG وPNG وWebP إلى صيغة تفتح على معظم الأجهزة.",
      problem: "الصورة لا تفتح، أو صيغتها غير مقبولة",
      steps: [
        "اختيار الصيغة المطلوبة، مثل JPG.",
        "اختيار صورة واحدة أو عدة صور، ومنها صور HEIC.",
        "تنزيل الصور بعد تحويلها.",
      ],
      faq: [
        {
          question: "لماذا لا تفتح صور الآيفون على بعض الأجهزة؟",
          answer:
            "يحفظ الآيفون الصور عادة بصيغة HEIC، وبعض الأجهزة لا تفتحها. تحويلها إلى JPG يجعلها تفتح في كل مكان تقريبًا.",
        },
        {
          question: "ماذا يحدث للخلفية الشفافة عند التحويل إلى JPG؟",
          answer:
            "تصبح بيضاء، لأن صيغة JPG لا تدعم الشفافية. صيغتا PNG وWebP تحتفظان بها.",
        },
      ],
    },
    en: {
      name: "Convert images",
      description:
        "Turn HEIC, JPG, PNG and WebP images into a format that opens on most devices.",
      problem: "The image does not open, or its format is not accepted",
      steps: [
        "Choose the format you need, such as JPG.",
        "Choose one image or several, HEIC photos included.",
        "Download the converted images.",
      ],
      faq: [
        {
          question: "Why do iPhone photos not open on some devices?",
          answer:
            "iPhones usually save photos as HEIC, which some devices cannot open. Convert them to JPG and they open almost everywhere.",
        },
        {
          question: "What happens to a transparent background in JPG?",
          answer:
            "It becomes white, because JPG does not support transparency. Choose PNG or WebP to keep it.",
        },
      ],
    },
  },
};
