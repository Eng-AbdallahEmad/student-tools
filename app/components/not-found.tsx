import { localeInfo, locales } from "../i18n/locales";
import { getMessages } from "../i18n/messages";
import { homePath } from "../site/paths";
import { PageLink } from "./page-link";

/** In both languages, because hosts serve one 404 file for the whole site. */
export function NotFound() {
  return (
    <main>
      {locales.map((locale) => {
        const t = getMessages(locale);
        return (
          <section key={locale} lang={locale} dir={localeInfo[locale].dir}>
            <h1>{t.notFound.title}</h1>
            <p>{t.notFound.text}</p>
            <PageLink to={homePath(locale)}>{t.notFound.homeLink}</PageLink>
          </section>
        );
      })}
    </main>
  );
}
