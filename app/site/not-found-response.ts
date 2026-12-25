import { data } from "react-router";

import { isLocale, type Locale } from "../i18n/locales";

/** Throw this from a loader to show the 404 page. */
export function notFound() {
  return data(null, { status: 404 });
}

export function requireLocale(value: string | undefined): Locale {
  if (!isLocale(value)) throw notFound();
  return value;
}
