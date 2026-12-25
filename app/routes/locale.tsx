import { Outlet } from "react-router";

import type { Route } from "./+types/locale";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { localeFromPath } from "../i18n/locales";
import { getMessages } from "../i18n/messages";

export default function LocaleLayout({ params }: Route.ComponentProps) {
  const locale = localeFromPath(`/${params.locale}`);

  return (
    <>
      <a href="#content">{getMessages(locale).skipToContent}</a>
      <SiteHeader locale={locale} />
      <main id="content" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
