import type { Tool } from "../types";

export const imageResize: Tool = {
  slug: "image-resize",
  category: "image",
  status: "planned",
  text: {
    ar: {
      name: "تغيير أبعاد الصور",
      description: "غيّر عرض الصورة وارتفاعها بالبكسل أو بالنسبة المئوية.",
      faq: [
        {
          question: "كيف أحافظ على شكل الصورة دون تمدد؟",
          answer:
            "اترك قفل النسبة مفعّلًا. عندما تغيّر العرض، يتغير الارتفاع معه تلقائيًا.",
        },
        {
          question: "هل يمكن تكبير صورة صغيرة؟",
          answer:
            "نعم، لكن التكبير لا يضيف تفاصيل جديدة، وقد تبدو الصورة أقل وضوحًا. ستنبهك الأداة قبل ذلك.",
        },
      ],
    },
    en: {
      name: "Resize images",
      description: "Change the width and height of an image in pixels or percent.",
      faq: [
        {
          question: "How do I avoid stretching the image?",
          answer:
            "Keep the ratio lock on. When you change the width, the height follows automatically.",
        },
        {
          question: "Can I enlarge a small image?",
          answer:
            "Yes, but enlarging does not add new detail, and the image may look less sharp. The tool warns you first.",
        },
      ],
    },
  },
};
