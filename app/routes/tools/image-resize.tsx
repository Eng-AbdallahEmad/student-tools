import { useLoaderData, type LoaderFunctionArgs } from "react-router";

import { ImageResize } from "../../tools/image-resize/image-resize";
import { loadTool } from "../../tools/load-tool";
import { toolMeta } from "../../tools/tool-meta";

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadTool({ ...params, slug: "image-resize" });

export const meta = toolMeta;

export default function ImageResizePage() {
  return <ImageResize tool={useLoaderData<typeof loader>()} />;
}
