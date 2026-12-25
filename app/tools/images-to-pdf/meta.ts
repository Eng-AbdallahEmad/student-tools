import type { Tool } from "../types";

export const imagesToPdf: Tool = {
  slug: "images-to-pdf",
  category: "pdf",
  status: "live",
  text: {
    ar: {
      name: "تحويل الصور إلى PDF",
      description: "جمع صور الواجب أو المحاضرة في ملف واحد مرتب.",
      problem: "صور الواجب يجب أن تصبح PDF",
      steps: [
        "اختيار الصور، ومنها صور HEIC.",
        "ترتيب الصور وتدويرها، ثم اختيار شكل الصفحة ووضوحها.",
        "إنشاء الملف، ومعرفة حجمه قبل التنزيل.",
      ],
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
        {
          question: "ماذا لو كان الملف أكبر من المطلوب؟",
          answer:
            "بعد إنشاء الملف يظهر حجمه، ومعه زر لإنشاء ملف أصغر من الصور نفسها. قد تقل حدة الكتابة الصغيرة.",
        },
      ],
    },
    en: {
      name: "Images to PDF",
      description:
        "Put photos of an assignment or lecture into one ordered PDF.",
      problem: "Assignment photos must become a PDF",
      steps: [
        "Choose the images, HEIC photos included.",
        "Order and turn them, then choose the page and how clear it should be.",
        "Create the file, and see its size before you download it.",
      ],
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
        {
          question: "What if the file is larger than allowed?",
          answer:
            "Its size is shown when it is ready, with a button that creates a smaller file from the same images. Small writing may be less sharp.",
        },
      ],
    },
  },
};
