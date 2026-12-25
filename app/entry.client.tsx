import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";

// React Router's default entry, plus this: a host can serve a page by its file
// name (/en/index.html). No route matches that, so React would replace the page
// with the 404 screen. Use the real address before React starts.
const { pathname, search, hash } = window.location;
if (pathname.endsWith("/index.html")) {
  const page = pathname.slice(0, -"index.html".length);
  window.history.replaceState(window.history.state, "", page + search + hash);
}

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter />
    </StrictMode>,
  );
});
