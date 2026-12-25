import type { Locale } from "../i18n/locales";
import { getMessages } from "../i18n/messages";

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getMessages(locale);

  return (
    <footer className="border-t-2 border-line">
      <div className="mx-auto max-w-sheet px-3.5 pt-4.5 pb-5.5 text-note desk:px-7.5">
        <p className="text-body font-bold">{t.siteName}</p>
        <p>{t.footerPrivacy}</p>
      </div>
    </footer>
  );
}
