import { useLoaderData, type LoaderFunctionArgs } from "react-router";

import { loadTool } from "../../tools/load-tool";
import { PdfMergeSplit } from "../../tools/pdf-merge-split/pdf-merge-split";
import { toolMeta } from "../../tools/tool-meta";

export const loader = ({ params }: LoaderFunctionArgs) =>
  loadTool({ ...params, slug: "pdf-merge-split" });

export const meta = toolMeta;

export default function PdfMergeSplitPage() {
  return <PdfMergeSplit tool={useLoaderData<typeof loader>()} />;
}
