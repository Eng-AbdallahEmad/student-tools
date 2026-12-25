import { ltr } from "../../i18n/bidi";
import type { Tool } from "../types";

export const pdfMergeSplit: Tool = {
  slug: "pdf-merge-split",
  category: "pdf",
  status: "live",
  text: {
    ar: {
      name: "دمج PDF وتقسيمه",
      description: "جمع الملفات في ملف واحد، أو اختيار صفحات منها.",
      problem: "المطلوب ملف PDF واحد",
      steps: [
        "اختيار ملفات PDF، ثم ترتيبها كما يجب أن تظهر.",
        "دمج الملفات، أو فتح الصفحات لاختيار بعضها وترتيبها وتدويرها.",
        "تنزيل الملف الجديد.",
      ],
      faq: [
        {
          question: "هل يتغيّر شكل الصفحات أو النص العربي؟",
          answer:
            "لا. تُنسخ الصفحات كما هي ولا تتحول إلى صور، فيبقى النص قابلًا للتحديد والبحث.",
        },
        {
          question: "كيف تُستخرج صفحات محددة؟",
          answer: `بعد اختيار الملف، تُفتح خطوة الصفحات. تُكتب فيها أرقام الصفحات أو نطاقاتها، مثل ${ltr("1-3, 7")}، أو تُحذف الصفحات الأخرى من القائمة.`,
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
      steps: [
        "Choose PDF files, then put them in the order you need.",
        "Merge the files, or open their pages to choose, order and turn some of them.",
        "Download the new file.",
      ],
      faq: [
        {
          question: "Do the pages or the Arabic text change?",
          answer:
            "No. Pages are copied as they are and never become images, so you can still select and search the text.",
        },
        {
          question: "How do I take out specific pages?",
          answer:
            "Choose the file, then open its pages. Type page numbers or ranges, such as 1-3, 7, or remove the other pages from the list.",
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
