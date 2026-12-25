import type { Localized } from "../i18n/locales";

/** The order here is the order on the home page. */
export const toolCategories = ["image", "pdf", "video", "study"] as const;

export type ToolCategory = (typeof toolCategories)[number];

export interface ToolText {
  name: string;
  description: string;
  faq: { question: string; answer: string }[];
}

export interface Tool {
  slug: string;
  category: ToolCategory;
  /** A planned tool is named on the home page but has no page and no link. */
  status: "planned" | "live";
  text: Localized<ToolText>;
}
