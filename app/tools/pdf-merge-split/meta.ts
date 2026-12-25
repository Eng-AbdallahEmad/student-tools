import { ltr } from "../../i18n/bidi";
import type { Tool } from "../types";

export const pdfMergeSplit: Tool = {
  slug: "pdf-merge-split",
  category: "pdf",
  status: "planned",
  text: {
    ar: {
      name: "دمج ملفات PDF وتقسيمها",
      description:
        "جمع عدة ملفات في ملف PDF واحد، أو استخراج الصفحات المطلوبة فقط، بأي ترتيب.",
      problem: "المطلوب ملف PDF واحد",
      faq: [
        {
          question: "كيف تُستخرج صفحات محددة؟",
          answer: `بكتابة أرقام الصفحات أو نطاقاتها، مثل ${ltr("1-3, 7")}، أو باختيارها من الصور المصغرة.`,
        },
        {
          question: "هل تعمل الأداة مع ملف محمي بكلمة مرور؟",
          answer: "لا. يجب إزالة الحماية أولًا من البرنامج الذي أنشأ الملف.",
        },
      ],
    },
    en: {
      name: "Merge and split PDF",
      description:
        "Join several files into one PDF, or take out only the pages you need, in any order.",
      problem: "One PDF file is required",
      faq: [
        {
          question: "How do I take out specific pages?",
          answer:
            "Type page numbers or ranges, such as 1-3, 7, or pick them from the thumbnails.",
        },
        {
          question: "Does it work with a password-protected file?",
          answer:
            "No. Remove the protection first, in the program that created the file.",
        },
      ],
    },
  },
};
