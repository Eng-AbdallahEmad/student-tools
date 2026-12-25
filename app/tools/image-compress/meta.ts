import { ltr } from "../../i18n/bidi";
import type { Tool } from "../types";

export const imageCompress: Tool = {
  slug: "image-compress",
  category: "image",
  status: "live",
  text: {
    ar: {
      name: "ضغط الصور",
      description: "تصغير حجم صور HEIC وJPG وPNG وWebP قبل تسليمها أو إرسالها.",
      problem: "الصورة أكبر من الحجم المسموح",
      privacy: "تُضغط الصور على هذا الجهاز، ولا تُرفع إلى أي مكان.",
      steps: [
        `تحديد الحجم المطلوب، مثل ${ltr("500\u00a0KB")}.`,
        "اختيار صورة واحدة أو عدة صور.",
        "تنزيل الصور بعد ضغطها.",
      ],
      faq: [
        {
          question: `هل يمكن تحديد حجم معين مثل ${ltr("500\u00a0KB")}؟`,
          answer:
            "نعم. تنخفض الجودة أولًا، ثم تصغر أبعاد الصورة إذا لم يكفِ ذلك.",
        },
        {
          question: "ماذا يحدث إذا كانت الصورة مضغوطة من قبل؟",
          answer:
            "إذا لم تصبح النتيجة أصغر، تظهر رسالة بذلك وتبقى الصورة الأصلية كما هي.",
        },
      ],
    },
    en: {
      name: "Compress images",
      description:
        "Make HEIC, JPG, PNG and WebP images smaller before you submit or send them.",
      problem: "The image is larger than the allowed size",
      privacy:
        "Images are compressed on this device and are not uploaded anywhere.",
      steps: [
        "Set the size you need, such as 500\u00a0KB.",
        "Choose one image or several.",
        "Download the compressed images.",
      ],
      faq: [
        {
          question: "Can I ask for a specific size, such as 500\u00a0KB?",
          answer:
            "Yes. The quality goes down first, then the dimensions if that is not enough.",
        },
        {
          question: "What if the image is already compressed?",
          answer:
            "If the result is not smaller, the tool says so and keeps your original image.",
        },
      ],
    },
  },
};
