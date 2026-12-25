import { Outlet } from "react-router";

import type { Route } from "./+types/locale";
import alexandriaArabic from "../fonts/alexandria-arabic-700.woff2";
import alexandriaLatin from "../fonts/alexandria-latin-700.woff2";
import almaraiArabic from "../fonts/almarai-arabic-400.woff2";
import almaraiLatin from "../fonts/almarai-latin-400.woff2";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { localeFromPath, type Localized } from "../i18n/locales";
import { getMessages } from "../i18n/messages";

/** The two fonts that the top of the page needs, so the text does not jump. */
const firstFonts: Localized<string[]> = {
  ar: [alexandriaArabic, almaraiArabic],
  en: [alexandriaLatin, almaraiLatin],
};

export default function LocaleLayout({ params }: Route.ComponentProps) {
  const locale = localeFromPath(`/${params.locale}`);

  return (
    <>
      {firstFonts[locale].map((href) => (
        <link
          key={href}
          rel="preload"
          href={href}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      ))}
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-3.5 focus:top-1 focus:z-1 focus:bg-ground focus:px-3 focus:py-2 focus:font-bold"
      >
        {getMessages(locale).skipToContent}
      </a>
      <SiteHeader locale={locale} />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto max-w-sheet outline-none desk:border-x-2 desk:border-line"
      >
        <Outlet />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
