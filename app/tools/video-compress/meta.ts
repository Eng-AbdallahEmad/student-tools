import type { Tool } from "../types";

export const videoCompress: Tool = {
  slug: "video-compress",
  category: "video",
  status: "planned",
  text: {
    ar: {
      name: "ضغط الفيديو",
      description:
        "صغّر حجم الفيديو قبل إرساله أو تسليمه، دون فرق ملحوظ في معظم الفيديوهات.",
      faq: [
        {
          question: "كم يستغرق ضغط الفيديو؟",
          answer:
            "يعتمد ذلك على جهازك وطول الفيديو، لأن الضغط يتم على جهازك نفسه. اترك الصفحة مفتوحة حتى ينتهي.",
        },
        {
          question: "لماذا لم يصغر حجم الفيديو؟",
          answer:
            "بعض الفيديوهات مضغوطة من قبل، مثل فيديوهات واتساب. في هذه الحالة نبقي ملفك الأصلي.",
        },
      ],
    },
    en: {
      name: "Compress video",
      description:
        "Make a video smaller before you send or submit it, with no noticeable difference in most videos.",
      faq: [
        {
          question: "How long does it take?",
          answer:
            "It depends on your device and the length of the video, because the work happens on your own device. Keep the page open until it finishes.",
        },
        {
          question: "Why did my video not get smaller?",
          answer:
            "Some videos are already compressed, such as WhatsApp videos. In that case we keep your original file.",
        },
      ],
    },
  },
};
