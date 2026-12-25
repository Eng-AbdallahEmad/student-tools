import { useLocation } from "react-router";

import { localeInfo, locales, type Locale } from "../i18n/locales";
import { getMessages } from "../i18n/messages";
import { homePath, switchLocalePath } from "../site/paths";
import { PageLink } from "./page-link";

export function SiteHeader({ locale }: { locale: Locale }) {
  const { pathname } = useLocation();
  const t = getMessages(locale);

  return (
    <header>
      <PageLink to={homePath(locale)}>{t.siteName}</PageLink>
      <nav aria-label={t.languageNav}>
        {locales
          .filter((other) => other !== locale)
          .map((other) => (
            <PageLink
              key={other}
              to={switchLocalePath(pathname, other)}
              lang={other}
              dir={localeInfo[other].dir}
              hrefLang={other}
            >
              {localeInfo[other].name}
            </PageLink>
          ))}
      </nav>
    </header>
  );
}
