import type { Tool } from "../types";

export const imagesToPdf: Tool = {
  slug: "images-to-pdf",
  category: "pdf",
  status: "planned",
  text: {
    ar: {
      name: "تحويل الصور إلى PDF",
      description:
        "اجمع صور الواجب أو المحاضرة في ملف PDF واحد مرتب وجاهز للتسليم.",
      faq: [
        {
          question: "هل أستطيع تغيير ترتيب الصفحات؟",
          answer: "نعم. رتّب الصور قبل إنشاء الملف، وكل صورة تصبح صفحة.",
        },
        {
          question: "ما مقاس الصفحة؟",
          answer:
            "اختر A4 إذا كنت ستطبع الملف، أو اجعل الصفحة بمقاس الصورة نفسها.",
        },
      ],
    },
    en: {
      name: "Images to PDF",
      description:
        "Put photos of your assignment or lecture into one ordered PDF, ready to submit.",
      faq: [
        {
          question: "Can I change the page order?",
          answer:
            "Yes. Arrange the images before creating the file. Each image becomes one page.",
        },
        {
          question: "What is the page size?",
          answer:
            "Choose A4 if you will print the file, or make each page the size of its image.",
        },
      ],
    },
  },
};
