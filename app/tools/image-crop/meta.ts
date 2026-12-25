import { ltr } from "../../i18n/bidi";
import type { Tool } from "../types";

export const imageCrop: Tool = {
  slug: "image-crop",
  category: "image",
  status: "planned",
  text: {
    ar: {
      name: "قص الصور",
      description:
        `اقتطع الجزء الذي تحتاجه من الصورة، بمقاس حر أو بنسبة ثابتة مثل صورة ${ltr("4×6")}.`,
      faq: [
        {
          question: "ما النسب الجاهزة؟",
          answer:
            `المربع 1:1، و4:3، و16:9، ومقاس الصورة ${ltr("4×6")}. ويمكنك القص بحرية دون نسبة محددة.`,
        },
        {
          question: "هل أستطيع تدوير الصورة قبل قصها؟",
          answer: "نعم. دوّر الصورة أولًا، ثم حدد الجزء الذي تريده.",
        },
      ],
    },
    en: {
      name: "Crop images",
      description:
        "Keep only the part of the image you need, freely or with a fixed ratio such as a 4x6 photo.",
      faq: [
        {
          question: "Which ratios are ready to use?",
          answer:
            "Square 1:1, 4:3, 16:9 and the 4x6 photo size. You can also crop freely without a fixed ratio.",
        },
        {
          question: "Can I rotate the image before cropping?",
          answer: "Yes. Rotate it first, then select the part you want.",
        },
      ],
    },
  },
};
