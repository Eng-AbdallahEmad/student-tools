import { useLoaderData, type LoaderFunctionArgs } from "react-router";

import { ImageCrop } from "../../tools/image-crop/image-crop";
import { loadTool } from "../../tools/load-tool";
import { toolMeta } from "../../tools/tool-meta";

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadTool({ ...params, slug: "image-crop" });

export const meta = toolMeta;

export default function ImageCropPage() {
  return <ImageCrop tool={useLoaderData<typeof loader>()} />;
}
