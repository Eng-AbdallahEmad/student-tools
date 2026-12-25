import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaArgs,
} from "react-router";

import { PreviewLinks } from "../components/preview-links";
import { ToolPage } from "../components/tool-page";
import { getMessages } from "../i18n/messages";
import { EmptyPanel } from "../tools/image-compress/panels";
import { previewPath } from "../tools/image-compress/preview/states";
import { loadTool } from "../tools/load-tool";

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
  const { locale, slug, text } = tool;
  const t = getMessages(locale);

  if (slug === "image-compress") {
    // Batch 03 replaces this with the working tool.
    return (
      <>
        <ToolPage tool={tool}>
          <EmptyPanel
            locale={locale}
            privacy={text.privacy ?? t.tool.privacy}
            onFiles={() =>
              window.location.assign(previewPath(locale, "chosen"))
            }
          />
        </ToolPage>
        <PreviewLinks locale={locale} />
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
