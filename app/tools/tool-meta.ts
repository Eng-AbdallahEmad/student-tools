import type { MetaArgs } from "react-router";

import { getMessages } from "../i18n/messages";
import type { loadTool } from "./load-tool";

// Tool pages use React Router's general types instead of "./+types/…", because
// those files are only generated for the tools that have a page (see routes.ts).

type ToolLoader = () => ReturnType<typeof loadTool>;

export function toolMeta({ loaderData }: MetaArgs<ToolLoader>) {
  if (!loaderData) return [];
  const { locale, text } = loaderData;
  return [
    { title: `${text.name} | ${getMessages(locale).siteName}` },
    { name: "description", content: text.description },
  ];
}
