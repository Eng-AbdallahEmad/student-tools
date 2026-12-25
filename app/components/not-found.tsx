import { localeInfo, locales } from "../i18n/locales";
import { getMessages } from "../i18n/messages";
import { homePath } from "../site/paths";
import { PageLink } from "./page-link";

/** In both languages, because hosts serve one 404 file for the whole site. */
export function NotFound() {
  return (
    <main className="mx-auto max-w-sheet">
      {locales.map((locale) => {
        const t = getMessages(locale);
        return (
          <section
            key={locale}
            lang={locale}
            dir={localeInfo[locale].dir}
            className="border-b-2 border-line px-3.5 py-7 desk:px-7 desk:py-12"
          >
            <h1 className="heading text-head desk:text-head-lg">
              {t.notFound.title}
            </h1>
            <p>{t.notFound.text}</p>
            <PageLink
              to={homePath(locale)}
              className="inline-flex min-h-11 items-center font-bold text-line underline underline-offset-6 hover:decoration-2"
            >
              {t.notFound.homeLink}
            </PageLink>
          </section>
        );
      })}
    </main>
  );
}
