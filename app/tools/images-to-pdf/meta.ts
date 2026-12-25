import type { Tool } from "../types";

export const imagesToPdf: Tool = {
  slug: "images-to-pdf",
  category: "pdf",
  status: "planned",
  text: {
    ar: {
      name: "تحويل الصور إلى PDF",
      description: "جمع صور الواجب أو المحاضرة في ملف PDF واحد مرتب.",
      problem: "صور الواجب يجب أن تصبح PDF",
      faq: [
        {
          question: "هل يمكن تغيير ترتيب الصفحات؟",
          answer: "نعم. يكون ترتيب الصور قبل إنشاء الملف، وكل صورة تصبح صفحة.",
        },
        {
          question: "ما مقاس الصفحة؟",
          answer:
            "مقاس A4 مناسب للطباعة، ويمكن أيضًا أن تكون الصفحة بمقاس الصورة نفسها.",
        },
      ],
    },
    en: {
      name: "Images to PDF",
      description:
        "Put photos of an assignment or lecture into one ordered PDF.",
      problem: "Assignment photos must become a PDF",
      faq: [
        {
          question: "Can I change the page order?",
          answer:
            "Yes. Arrange the images before creating the file. Each image becomes one page.",
        },
        {
          question: "What is the page size?",
          answer:
            "A4 suits printing. Each page can also be the size of its image.",
        },
      ],
    },
  },
};
