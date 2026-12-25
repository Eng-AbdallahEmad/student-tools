export const ar = {
  siteName: "أدوات الطالب",
  skipToContent: "الانتقال إلى المحتوى",
  languageNav: "اللغة",
  footerPrivacy: "الملفات لا تغادر الجهاز. كل أداة تعمل داخل المتصفح.",
  ad: "إعلان",
  home: {
    metaTitle: "أدوات مجانية لملفات الجامعة",
    metaDescription:
      "أدوات مجانية لطلاب الجامعة: ضغط الصور والفيديو، ودمج ملفات PDF، وحساب المعدل. تعمل داخل المتصفح دون رفع أي ملف.",
    title: "ما المشكلة في الملف؟",
    intro:
      "أدوات مجانية لطلاب الجامعة تعمل على هذا الجهاز مباشرة، دون تسجيل ودون رفع أي ملف.",
    /** Marks each answer, like the choices on an answer sheet. */
    letters: ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح", "ط", "ي", "ك", "ل"],
    studyHeading: "أدوات الدراسة",
    soon: "قريبًا",
    privacyHeading: "أين تذهب الملفات؟",
    privacyText:
      "لا تذهب إلى أي مكان. تعمل الأدوات داخل المتصفح، فلا نستلم نسخة من الملف ولا نعرف اسمه.",
  },
  tool: {
    planned: "هذه الأداة قيد الإعداد.",
    privacy: "تعمل هذه الأداة على هذا الجهاز، ولا يُرفع أي ملف إلى أي مكان.",
    stepsHeading: "طريقة الاستخدام",
    relatedHeading: "أدوات أخرى",
    faqHeading: "أسئلة شائعة",
  },
  notFound: {
    title: "الصفحة غير موجودة",
    text: "قد يكون الرابط قديمًا أو غير صحيح.",
    homeLink: "الصفحة الرئيسية",
  },
  error: {
    title: "حدث خطأ في الصفحة",
    text: "يمكن إعادة تحميل الصفحة. إذا تكرر الخطأ، فقد يفيد استخدام متصفح آخر.",
  },
  entry: {
    text: "جارٍ الانتقال إلى النسخة العربية.",
    link: "الموقع بالعربية",
  },
};

/** Arabic is written first, so it defines which keys every language needs. */
export type Messages = typeof ar;
