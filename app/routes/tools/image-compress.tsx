import { useLoaderData, type LoaderFunctionArgs } from "react-router";

import { PreviewLinks } from "../../components/preview-links";
import { ImageCompress } from "../../tools/image-compress/image-compress";
import { loadTool } from "../../tools/load-tool";
import { toolMeta } from "../../tools/tool-meta";

// Vite puts the value into the code, so the real build drops these links.
const showPreviewLinks =
  import.meta.env.DEV || import.meta.env.VITE_PREVIEW_LINKS === "true";

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadTool({ ...params, slug: "image-compress" });

export const meta = toolMeta;

export default function ImageCompressPage() {
  const tool = useLoaderData<typeof loader>();
  return (
    <>
      <ImageCompress tool={tool} />
      {showPreviewLinks && <PreviewLinks locale={tool.locale} />}
    </>
  );
}
