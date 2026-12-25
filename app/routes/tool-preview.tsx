import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaArgs,
} from "react-router";

import { PreviewLinks } from "../components/preview-links";
import { ToolPage } from "../components/tool-page";
import { notFound } from "../site/not-found-response";
import { PreviewPanel } from "../tools/image-compress/preview/preview-panel";
import { isPreviewState } from "../tools/image-compress/preview/states";
import { loadTool } from "../tools/load-tool";

// The states of image compress with sample data. routes.ts adds this route only
// in development and in the preview build.

export function loader({ params }: LoaderFunctionArgs) {
  if (!isPreviewState(params.state)) throw notFound();
  return {
    tool: loadTool({ locale: params.locale, slug: "image-compress" }),
    state: params.state,
  };
}

export function meta({ loaderData }: MetaArgs<typeof loader>) {
  if (!loaderData) return [];
  return [
    { title: `${loaderData.tool.text.name}: ${loaderData.state}` },
    { name: "robots", content: "noindex" },
  ];
}

export default function ToolPreview() {
  const { tool, state } = useLoaderData<typeof loader>();
  return (
    <>
      <ToolPage
        tool={tool}
        ads={
          ![
            "working",
            "error",
            "too-many-pixels",
            "damaged",
            "stopped",
            "smaller-failed",
            "several-working",
            "several-mixed",
            "several-refused",
            "several-worst-case",
            "worst-case",
          ].includes(state)
        }
      >
        <PreviewPanel locale={tool.locale} state={state} />
      </ToolPage>
      <PreviewLinks locale={tool.locale} />
    </>
  );
}
