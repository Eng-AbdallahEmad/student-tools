import { PageLink } from "../components/page-link";
import { defaultLocale, localeInfo, locales } from "../i18n/locales";
import { getMessages } from "../i18n/messages";
import { homePath } from "../site/paths";

export function meta() {
  return [
    { title: getMessages(defaultLocale).siteName },
    { httpEquiv: "refresh", content: `0;url=${homePath(defaultLocale)}` },
  ];
}

export default function Entry() {
  return (
    <main>
      <h1>{getMessages(defaultLocale).siteName}</h1>
      <p>{getMessages(defaultLocale).entry.text}</p>
      <ul>
        {locales.map((locale) => (
          <li key={locale} lang={locale} dir={localeInfo[locale].dir}>
            <PageLink to={homePath(locale)}>
              {getMessages(locale).entry.link}
            </PageLink>
          </li>
        ))}
      </ul>
    </main>
  );
}
