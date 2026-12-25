import { useLoaderData, type LoaderFunctionArgs } from "react-router";

import { ImageConvert } from "../../tools/image-convert/image-convert";
import { loadTool } from "../../tools/load-tool";
import { toolMeta } from "../../tools/tool-meta";

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadTool({ ...params, slug: "image-convert" });

export const meta = toolMeta;

export default function ImageConvertPage() {
  return <ImageConvert tool={useLoaderData<typeof loader>()} />;
}
