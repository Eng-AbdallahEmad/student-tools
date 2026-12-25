import { useLoaderData, type LoaderFunctionArgs } from "react-router";

import { loadTool } from "../../tools/load-tool";
import { ImagesToPdf } from "../../tools/images-to-pdf/images-to-pdf";
import { toolMeta } from "../../tools/tool-meta";

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadTool({ ...params, slug: "images-to-pdf" });

export const meta = toolMeta;

export default function ImagesToPdfPage() {
  return <ImagesToPdf tool={useLoaderData<typeof loader>()} />;
}
