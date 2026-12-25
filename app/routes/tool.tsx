import { useState } from "react";
import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaArgs,
} from "react-router";

import { PreviewLinks } from "../components/preview-links";
import { ToolPage } from "../components/tool-page";
import { getMessages } from "../i18n/messages";
import {
  ChosenPanel,
  EmptyPanel,
  type ImageFile,
} from "../tools/image-compress/panels";
import { previewPath } from "../tools/image-compress/preview/states";
import {
  defaultTargetBytes,
  type TargetBytes,
} from "../tools/image-compress/target-size";
import { loadTool, type ToolData } from "../tools/load-tool";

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

/** Batch 03 adds the compression. Until then, only the choices work. */
function ImageCompress({ tool }: { tool: ToolData }) {
  const { locale, text } = tool;
  const [targetBytes, setTargetBytes] =
    useState<TargetBytes>(defaultTargetBytes);
  const [file, setFile] = useState<ImageFile | null>(null);
  const choose = ([first]: File[]) =>
    setFile({ name: first.name, bytes: first.size });

  return (
    <>
      <ToolPage tool={tool}>
        {file ? (
          <ChosenPanel
            locale={locale}
            file={file}
            targetBytes={targetBytes}
            onTargetChange={setTargetBytes}
            onStart={() =>
              window.location.assign(previewPath(locale, "working"))
            }
            onFiles={choose}
          />
        ) : (
          <EmptyPanel
            locale={locale}
            privacy={text.privacy ?? getMessages(locale).tool.privacy}
            targetBytes={targetBytes}
            onTargetChange={setTargetBytes}
            onFiles={choose}
          />
        )}
      </ToolPage>
      <PreviewLinks locale={locale} />
    </>
  );
}

export default function ToolRoute() {
  const tool = useLoaderData<typeof loader>();
  const { locale, slug } = tool;
  const t = getMessages(locale);

  if (slug === "image-compress") return <ImageCompress tool={tool} />;

  return (
    <ToolPage tool={tool} ads={false}>
      <p className="border-t-2 border-line px-3.5 py-4 desk:p-7">
        {t.tool.planned}
      </p>
    </ToolPage>
  );
}
