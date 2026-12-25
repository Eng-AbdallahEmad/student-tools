import type { Tool } from "../types";

export const gpaCalculator: Tool = {
  slug: "gpa-calculator",
  category: "study",
  status: "planned",
  text: {
    ar: {
      name: "حساب المعدل GPA",
      description:
        "المعدل الفصلي والتراكمي بالساعات المعتمدة، والمعدل المطلوب للوصول إلى هدف محدد.",
      privacy: "تُحفظ المواد على هذا الجهاز فقط.",
      faq: [
        {
          question: "ما أنظمة الدرجات المتاحة؟",
          answer:
            "نظام 4.0 ونظام 5.0 والنسبة المئوية، ويمكن تعديل الدرجات حسب نظام الجامعة.",
        },
        {
          question: "هل النتيجة رسمية؟",
          answer:
            "لا. النتيجة للاسترشاد فقط، ولائحة الجامعة هي المرجع النهائي.",
        },
      ],
    },
    en: {
      name: "GPA calculator",
      description:
        "Semester and cumulative GPA by credit hours, and what you need to reach a goal.",
      privacy: "Courses are saved on this device only.",
      faq: [
        {
          question: "Which grading scales are available?",
          answer:
            "4.0, 5.0 and percentage. You can edit the grades to match your university's scale.",
        },
        {
          question: "Is the result official?",
          answer:
            "No. It is only a guide. The university's own regulation is the final reference.",
        },
      ],
    },
  },
};
