import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaArgs,
} from "react-router";

import { PreviewLinks } from "../components/preview-links";
import { ToolPage } from "../components/tool-page";
import { getMessages } from "../i18n/messages";
import { ImageCompress } from "../tools/image-compress/image-compress";
import { loadTool } from "../tools/load-tool";

// Vite puts the value into the code, so the real build drops these links.
const showPreviewLinks =
  import.meta.env.DEV || import.meta.env.VITE_PREVIEW_LINKS === "true";

// Uses React Router's general types instead of "./+types/tool", because that
// file is only generated when at least one tool has a page (see routes.ts).

export function loader({ params }: LoaderFunctionArgs) {
  return loadTool(params);
}

export function meta({ loaderData }: MetaArgs<typeof loader>) {
  if (!loaderData) return [];
  const { locale, text } = loaderData;
  return [
    { title: `${text.name} | ${getMessages(locale).siteName}` },
    { name: "description", content: text.description },
  ];
}

export default function ToolRoute() {
  const tool = useLoaderData<typeof loader>();
  const { locale, slug } = tool;
  const t = getMessages(locale);

  if (slug === "image-compress") {
    return (
      <>
        <ImageCompress tool={tool} />
        {showPreviewLinks && <PreviewLinks locale={locale} />}
      </>
    );
  }

  return (
    <ToolPage tool={tool} ads={false}>
      <p className="border-t-2 border-line px-3.5 py-4 desk:p-7">
        {t.tool.planned}
      </p>
    </ToolPage>
  );
}
