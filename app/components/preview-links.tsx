import type { Locale } from "../i18n/locales";
import { toolPath } from "../site/paths";
import {
  previewPath,
  previewStates,
} from "../tools/image-compress/preview/states";
import { PageLink } from "./page-link";

/** Jumps between the states of the design. Preview build only. */
export function PreviewLinks({ locale }: { locale: Locale }) {
  const links = [
    { name: "empty", to: toolPath(locale, "image-compress") },
    ...previewStates.map((state) => ({
      name: state,
      to: previewPath(locale, state),
    })),
  ];
  return (
    <nav
      aria-label="Preview"
      dir="ltr"
      lang="en"
      className="flex flex-wrap gap-x-5 border-t-2 border-dashed border-ink-quiet px-3.5 text-note"
    >
      {links.map(({ name, to }) => (
        <PageLink
          key={name}
          to={to}
          className="flex min-h-11 items-center underline"
        >
          {name}
        </PageLink>
      ))}
    </nav>
  );
}
