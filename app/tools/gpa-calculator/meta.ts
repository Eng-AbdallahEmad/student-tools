import type { Tool } from "../types";

export const gpaCalculator: Tool = {
  slug: "gpa-calculator",
  category: "study",
  status: "planned",
  text: {
    ar: {
      name: "حساب المعدل GPA",
      description:
        "احسب معدلك الفصلي والتراكمي بالساعات المعتمدة، واعرف ما تحتاجه للوصول إلى هدفك.",
      faq: [
        {
          question: "ما أنظمة الدرجات المتاحة؟",
          answer:
            "نظام 4.0 ونظام 5.0 والنسبة المئوية. وإذا كان نظام جامعتك مختلفًا، يمكنك تعديل الدرجات بنفسك.",
        },
        {
          question: "هل النتيجة رسمية؟",
          answer:
            "لا. النتيجة للاسترشاد فقط، ولائحة جامعتك هي المرجع النهائي.",
        },
      ],
    },
    en: {
      name: "GPA calculator",
      description:
        "Calculate your semester and cumulative GPA by credit hours, and see what you need to reach your goal.",
      faq: [
        {
          question: "Which grading scales are available?",
          answer:
            "4.0, 5.0 and percentage. If your university uses another scale, you can edit the grades yourself.",
        },
        {
          question: "Is the result official?",
          answer:
            "No. It is only a guide. Your university's own regulation is the final reference.",
        },
      ],
    },
  },
};
