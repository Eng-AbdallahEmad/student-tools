import type { Tool } from "../types";

export const imageResize: Tool = {
  slug: "image-resize",
  category: "image",
  status: "live",
  text: {
    ar: {
      name: "تغيير أبعاد الصور",
      description: "تغيير عرض الصورة وارتفاعها بالبكسل أو بالنسبة المئوية.",
      problem: "أبعاد الصورة غير مناسبة",
      steps: [
        "كتابة العرض أو الارتفاع بالبكسل، أو اختيار نسبة مئوية.",
        "اختيار صورة واحدة أو عدة صور.",
        "تنزيل الصور بالأبعاد الجديدة.",
      ],
      faq: [
        {
          question: "كيف يبقى شكل الصورة دون تمدد؟",
          answer:
            "بإبقاء قفل النسبة مفعّلًا. عند تغيير العرض، يتغير الارتفاع معه تلقائيًا.",
        },
        {
          question: "هل يمكن تكبير صورة صغيرة؟",
          answer:
            "نعم، لكن التكبير لا يضيف تفاصيل جديدة، وقد تبدو الصورة أقل وضوحًا. يظهر تنبيه قبل ذلك.",
        },
      ],
    },
    en: {
      name: "Resize images",
      description:
        "Change the width and height of an image in pixels or percent.",
      problem: "The image has the wrong dimensions",
      steps: [
        "Type a width or height in pixels, or choose a percent.",
        "Choose one image or several.",
        "Download the images in their new dimensions.",
      ],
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
