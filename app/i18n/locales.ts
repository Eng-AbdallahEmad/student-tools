export const locales = ["ar", "en"] as const;

export type Locale = (typeof locales)[number];

/** Text or data that must exist in every language. */
export type Localized<T> = Record<Locale, T>;

export const defaultLocale: Locale = "ar";

export const localeInfo: Localized<{ dir: "rtl" | "ltr"; name: string }> = {
  ar: { dir: "rtl", name: "العربية" },
  en: { dir: "ltr", name: "English" },
};

export function isLocale(value: unknown): value is Locale {
  return locales.some((locale) => locale === value);
}

/** The locale in the first URL segment, or the default one ("/", 404 page). */
export function localeFromPath(pathname: string): Locale {
  const segment = pathname.split("/")[1];
  return isLocale(segment) ? segment : defaultLocale;
}
