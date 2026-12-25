import { NotFound } from "../components/not-found";
import { defaultLocale } from "../i18n/locales";
import { getMessages } from "../i18n/messages";
import { staticPage } from "../site/static-page";

export const handle = staticPage;

export function meta() {
  return [
    { title: getMessages(defaultLocale).notFound.title },
    { name: "robots", content: "noindex" },
  ];
}

export default NotFound;
