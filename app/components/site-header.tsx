import { useLocation } from "react-router";

import { localeInfo, locales, type Locale } from "../i18n/locales";
import { getMessages } from "../i18n/messages";
import { homePath, switchLocalePath } from "../site/paths";
import { PageLink } from "./page-link";

const link =
  "flex min-h-11.5 items-center font-bold underline-offset-6 hover:underline";

export function SiteHeader({ locale }: { locale: Locale }) {
  const { pathname } = useLocation();
  const t = getMessages(locale);

  return (
    <header className="border-b-2 border-line">
      <div className="mx-auto flex max-w-sheet items-center justify-between px-3.5 desk:px-7.5">
        <PageLink to={homePath(locale)} className={link}>
          {t.siteName}
        </PageLink>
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
                className={link}
              >
                {localeInfo[other].name}
              </PageLink>
            ))}
        </nav>
      </div>
    </header>
  );
}
