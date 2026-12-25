import { ltr } from "../../i18n/bidi";
import type { Tool } from "../types";

export const pdfMergeSplit: Tool = {
  slug: "pdf-merge-split",
  category: "pdf",
  status: "planned",
  text: {
    ar: {
      name: "دمج PDF وتقسيمه",
      description: "جمع الملفات في ملف واحد، أو اختيار صفحات منها.",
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
      description: "Join files into one, or take out the pages you need.",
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
