import { ar, type Messages } from "./ar";
import { en } from "./en";
import type { Locale, Localized } from "./locales";

const messages: Localized<Messages> = { ar, en };

export function getMessages(locale: Locale): Messages {
  return messages[locale];
}
