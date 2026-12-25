import type { Locale } from "../i18n/locales";
import { getMessages } from "../i18n/messages";

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getMessages(locale);

  return (
    <footer>
      <p>{t.siteName}</p>
      <p>{t.footerPrivacy}</p>
    </footer>
  );
}
