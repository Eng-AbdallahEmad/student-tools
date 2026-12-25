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
    <main className="px-3.5 py-7 desk:px-7">
      <h1 className="heading text-head">
        {getMessages(defaultLocale).siteName}
      </h1>
      <p>{getMessages(defaultLocale).entry.text}</p>
      <ul>
        {locales.map((locale) => (
          <li key={locale} lang={locale} dir={localeInfo[locale].dir}>
            <PageLink
              to={homePath(locale)}
              className="inline-flex min-h-11 items-center font-bold text-line underline underline-offset-6"
            >
              {getMessages(locale).entry.link}
            </PageLink>
          </li>
        ))}
      </ul>
    </main>
  );
}
