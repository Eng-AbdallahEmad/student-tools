import { isLocale, type Locale } from "../i18n/locales";

export function homePath(locale: Locale): string {
  return `/${locale}`;
}

export function toolPath(locale: Locale, slug: string): string {
  return `/${locale}/tools/${slug}`;
}

/**
 * The same page in another language. Trailing slashes are dropped because some
 * hosts add them, and the link must match the prerendered HTML either way.
 */
export function switchLocalePath(pathname: string, locale: Locale): string {
  const [, first, ...rest] = pathname.replace(/\/+$/, "").split("/");
  if (!isLocale(first)) return homePath(locale);
  return [homePath(locale), ...rest].join("/");
}
