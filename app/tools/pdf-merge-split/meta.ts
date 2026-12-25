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
        "اجمع عدة ملفات في ملف PDF واحد، أو استخرج الصفحات التي تحتاجها فقط، ورتبها كما تريد.",
      faq: [
        {
          question: "كيف أستخرج صفحات محددة؟",
          answer:
            `اكتب أرقام الصفحات أو نطاقاتها، مثل ${ltr("1-3, 7")}، أو اخترها من الصور المصغرة.`,
        },
        {
          question: "هل تعمل الأداة مع ملف محمي بكلمة مرور؟",
          answer:
            "لا. أزل الحماية من البرنامج الذي أنشأ الملف أولًا، ثم اختره من جديد.",
        },
      ],
    },
    en: {
      name: "Merge and split PDF",
      description:
        "Join several files into one PDF, or take out only the pages you need, in the order you want.",
      faq: [
        {
          question: "How do I take out specific pages?",
          answer:
            "Type page numbers or ranges, such as 1-3, 7, or pick them from the thumbnails.",
        },
        {
          question: "Does it work with a password-protected file?",
          answer:
            "No. Remove the protection in the program that created the file, then choose it again.",
        },
      ],
    },
  },
};
