import { ltr } from "../../i18n/bidi";
import type { Localized } from "../../i18n/locales";
import { dimensionsAr, imageText } from "../shared/image-text";
import type { Corner, RatioName, Shape } from "./frame";

/** Every ratio, as it starts and after a switch. */
const names: Record<RatioName, [string, string]> = {
  free: ["", ""],
  square: ["", ""],
  "4:3": ["4:3", "3:4"],
  "16:9": ["16:9", "9:16"],
  "4x6": ["4×6", "6×4"],
};
const nameOf = ({ ratio, switched }: Shape) => names[ratio][switched ? 1 : 0];

const common = imageText(
  {
    verb: "قص",
    noun: "القص",
    onIt: "قصها",
    notDone: "لم تُقص",
    rowNotDone: "لم تُقص",
  },
  { verb: "Crop", ing: "Cropping", noun: "cropping", done: "cropped" },
);

const cornersAr: Record<Corner, string> = {
  tl: "الزاوية العليا اليسرى",
  tr: "الزاوية العليا اليمنى",
  bl: "الزاوية السفلى اليسرى",
  br: "الزاوية السفلى اليمنى",
};

const ar = {
  ...common.ar,
  chooseOne: "اختيار صورة",
  dropOne: "إفلات الصورة هنا",
  onlyFirst: "تُقص صورة واحدة في كل مرة، لذلك فُتحت الصورة الأولى فقط.",
  opening: "جارٍ فتح الصورة",
  part: "الجزء المطلوب",
  editor: "تحديد الجزء المطلوب من الصورة",
  help: "الأسهم تحرّك الإطار أو الزاوية. مع زر Shift تكون الخطوة أصغر.",
  frame: "الإطار",
  corners: cornersAr,
  ratio: "نسبة العرض إلى الارتفاع",
  ratioName: (shape: Shape): string => {
    if (shape.ratio === "free") return "حر";
    if (shape.ratio === "square") return "مربع";
    return ltr(nameOf(shape));
  },
  switchTo: { upright: "تبديل إلى الطول", wide: "تبديل إلى العرض" },
  isNow: { upright: "الإطار بالطول.", wide: "الإطار بالعرض." },
  squareNote: "مربع كامل لصورة الحساب، دون قص الزوايا.",
  cardNote: "مقاس الصورة الشخصية.",
  hint: "يمكن سحب الإطار أو زواياه، والتكبير بإصبعين.",
  size: (width: number, height: number) => dimensionsAr(width, height),
  turn: "تدوير إلى اليمين",
  closer: "تكبير العرض",
  farther: "تصغير العرض",
  nothing: "الإطار حول الصورة كلها. يجب تحديد جزء منها.",
  resultAlt: "الصورة بعد القص",
  again: "تعديل القص",
};

export type CropText = typeof ar;

const en: CropText = {
  ...common.en,
  chooseOne: "Choose an image",
  dropOne: "Drop an image here",
  onlyFirst: "Images are cropped one at a time, so only the first one is open.",
  opening: "Opening the image",
  part: "The part you need",
  editor: "Select the part of the image that you need",
  help: "The arrow keys move the frame or the corner. With Shift, the steps are smaller.",
  frame: "Frame",
  corners: {
    tl: "Top left corner",
    tr: "Top right corner",
    bl: "Bottom left corner",
    br: "Bottom right corner",
  },
  ratio: "Ratio of width to height",
  ratioName: (shape) => {
    if (shape.ratio === "free") return "Free";
    if (shape.ratio === "square") return "Square";
    return nameOf(shape);
  },
  switchTo: { upright: "Switch to upright", wide: "Switch to wide" },
  isNow: { upright: "The frame is upright.", wide: "The frame is wide." },
  squareNote: "A full square for a profile photo, with all its corners.",
  cardNote: "The size of an ID photo.",
  hint: "Drag the frame or its corners. Zoom with two fingers.",
  size: (width, height) => `${width}×${height}`,
  turn: "Turn right",
  closer: "Zoom in",
  farther: "Zoom out",
  nothing: "The frame is around the whole image. Select a part of it.",
  resultAlt: "The cropped image",
  again: "Change the crop",
};

export const cropText: Localized<CropText> = { ar, en };
