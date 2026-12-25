import { notFound, requireLocale } from "../site/not-found-response";
import { toolsWithPage } from "./registry";

/** Data of one tool page. Use it only in loaders (see registry.ts). */
export function loadTool(params: { locale?: string; slug?: string }) {
  const locale = requireLocale(params.locale);
  const tool = toolsWithPage.find(({ slug }) => slug === params.slug);
  if (!tool) throw notFound();

  const others = toolsWithPage.filter((other) => other !== tool);
  const related = [
    ...others.filter(({ category }) => category === tool.category),
    ...others.filter(({ category }) => category !== tool.category),
  ];

  return {
    locale,
    slug: tool.slug,
    status: tool.status,
    text: tool.text[locale],
    related: related
      .slice(0, 4)
      .map(({ slug, text }) => ({ slug, name: text[locale].name })),
  };
}

export type ToolData = ReturnType<typeof loadTool>;
