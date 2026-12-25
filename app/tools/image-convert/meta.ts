import type { Tool } from "../types";

export const imageConvert: Tool = {
  slug: "image-convert",
  category: "image",
  status: "planned",
  text: {
    ar: {
      name: "تحويل صيغة الصور",
      description:
        "حوّل صور HEIC وJPG وPNG وWebP إلى صيغة يفتحها أي جهاز ويقبلها موقع الكلية.",
      faq: [
        {
          question: "لماذا لا تفتح صور الآيفون عند زملائي؟",
          answer:
            "يحفظ الآيفون الصور عادة بصيغة HEIC، وبعض الأجهزة لا تفتحها. حوّلها إلى JPG لتفتح في كل مكان تقريبًا.",
        },
        {
          question: "ماذا يحدث للخلفية الشفافة عند التحويل إلى JPG؟",
          answer:
            "تصبح بيضاء، لأن صيغة JPG لا تدعم الشفافية. اختر PNG أو WebP إذا أردت الاحتفاظ بها.",
        },
      ],
    },
    en: {
      name: "Convert images",
      description:
        "Turn HEIC, JPG, PNG and WebP images into a format that opens on any device and that the portal accepts.",
      faq: [
        {
          question: "Why can my classmates not open my iPhone photos?",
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
