import type { Tool } from "../types";

export const imageCompress: Tool = {
  slug: "image-compress",
  category: "image",
  status: "planned",
  text: {
    ar: {
      name: "ضغط الصور",
      description:
        "صغّر حجم صور JPG وPNG وWebP حتى يقبلها موقع الكلية، صورة واحدة أو عدة صور معًا.",
      faq: [
        {
          question: "هل أستطيع تحديد حجم معين مثل 500 كيلوبايت؟",
          answer:
            "نعم. اختر الحجم المطلوب، وستخفض الأداة الجودة أولًا، ثم تصغّر أبعاد الصورة إذا لم يكفِ ذلك.",
        },
        {
          question: "ماذا يحدث إذا كانت الصورة مضغوطة من قبل؟",
          answer:
            "إذا لم تصبح النتيجة أصغر، فستخبرك الأداة بذلك وتبقي صورتك الأصلية كما هي.",
        },
      ],
    },
    en: {
      name: "Compress images",
      description:
        "Make JPG, PNG and WebP images small enough for the college portal, one image or several at once.",
      faq: [
        {
          question: "Can I ask for a specific size, such as 500 KB?",
          answer:
            "Yes. Choose the size you need. The tool lowers the quality first, then reduces the dimensions if that is not enough.",
        },
        {
          question: "What if the image is already compressed?",
          answer:
            "If the result is not smaller, the tool tells you and keeps your original image.",
        },
      ],
    },
  },
};
