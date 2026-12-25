import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useMatches,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { NotFound } from "./components/not-found";
import { localeFromPath, localeInfo } from "./i18n/locales";
import { getMessages } from "./i18n/messages";
import { isStaticHandle } from "./site/static-page";

export function Layout({ children }: { children: React.ReactNode }) {
  const locale = localeFromPath(useLocation().pathname);
  const isStatic = useMatches().some((match) => isStaticHandle(match.handle));

  return (
    <html lang={locale} dir={localeInfo[locale].dir}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* No icon until batch 02. This stops browsers from asking for one. */}
        <link rel="icon" href="data:," />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        {!isStatic && (
          <>
            <ScrollRestoration />
            <Scripts />
          </>
        )}
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = getMessages(localeFromPath(useLocation().pathname));

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <>
        <title>{t.notFound.title}</title>
        <NotFound />
      </>
    );
  }

  return (
    <main className="px-3.5 py-7 desk:px-7">
      <title>{t.error.title}</title>
      <h1 className="heading text-head">{t.error.title}</h1>
      <p>{t.error.text}</p>
      {import.meta.env.DEV && error instanceof Error && (
        <pre dir="ltr" className="overflow-x-auto text-note">
          {error.stack}
        </pre>
      )}
    </main>
  );
}
