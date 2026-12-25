import type { Localized } from "../i18n/locales";

export type ToolCategory = "image" | "pdf" | "video" | "study";

export interface ToolText {
  name: string;
  description: string;
  /** The answer on the home page that leads here. File tools need it. */
  problem?: string;
  /** Replaces the general privacy note. */
  privacy?: string;
  steps?: string[];
  faq: { question: string; answer: string }[];
}

export interface Tool {
  slug: string;
  category: ToolCategory;
  /** A planned tool is named on the home page but has no page and no link. */
  status: "planned" | "live";
  text: Localized<ToolText>;
}
