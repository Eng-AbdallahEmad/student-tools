import { locales } from "../i18n/locales";
import type { Tool } from "../tools/types";
import { homePath, toolPath } from "./paths";

/** Every page that visitors and search engines should find. */
export function publicPaths(toolsWithPage: readonly Tool[]): string[] {
  return locales.flatMap((locale) => [
    homePath(locale),
    ...toolsWithPage.map((tool) => toolPath(locale, tool.slug)),
  ]);
}
