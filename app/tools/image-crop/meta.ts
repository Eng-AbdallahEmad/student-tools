import { ltr } from "../../i18n/bidi";
import type { Tool } from "../types";

export const imageCrop: Tool = {
  slug: "image-crop",
  category: "image",
  status: "live",
  text: {
    ar: {
      name: "قص الصور",
      description: `اقتطاع الجزء المطلوب من الصورة، بمقاس حر أو بنسبة ثابتة مثل صورة ${ltr("4×6")}.`,
      problem: "المطلوب جزء من الصورة فقط",
      steps: [
        "اختيار صورة واحدة.",
        "سحب الإطار أو زواياه حول الجزء المطلوب، أو اختيار نسبة جاهزة.",
        "تنزيل الصورة بعد قصها.",
      ],
      faq: [
        {
          question: "ما النسب الجاهزة؟",
          answer: `المربع لصورة الحساب، و${ltr("4:3")}، و${ltr("16:9")}، ومقاس الصورة الشخصية ${ltr("4×6")}. يبدّل زر واحد بين الطول والعرض. ويمكن القص بحرية دون نسبة محددة.`,
        },
        {
          question: "هل يمكن تدوير الصورة قبل قصها؟",
          answer: "نعم. يدور الإطار مع الصورة، ويمكن تعديله بعد ذلك.",
        },
      ],
    },
    en: {
      name: "Crop images",
      description:
        "Keep only the part of the image you need, freely or with a fixed ratio such as a 4×6 photo.",
      problem: "Only part of the image is needed",
      steps: [
        "Choose one image.",
        "Drag the frame or its corners around the part you need, or choose a ratio.",
        "Download the cropped image.",
      ],
      faq: [
        {
          question: "Which ratios are ready to use?",
          answer:
            "A square for profile photos, 4:3, 16:9 and the 4×6 ID photo. One button switches between upright and wide. You can also crop freely without a fixed ratio.",
        },
        {
          question: "Can I rotate the image before cropping?",
          answer:
            "Yes. The frame turns with the image, and you can still change it.",
        },
      ],
    },
  },
};
