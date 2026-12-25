import { useLoaderData, type LoaderFunctionArgs } from "react-router";

import { ToolPage } from "../components/tool-page";
import { getMessages } from "../i18n/messages";
import { loadTool } from "../tools/load-tool";
import { toolMeta } from "../tools/tool-meta";

// A planned tool that is not built yet. Preview build and development only.

export const loader = ({ params }: LoaderFunctionArgs) => loadTool(params);

export const meta = toolMeta;

export default function PlannedToolPage() {
  const tool = useLoaderData<typeof loader>();
  return (
    <ToolPage tool={tool} ads={false}>
      <p className="border-t-2 border-line px-3.5 py-4 desk:p-7">
        {getMessages(tool.locale).tool.planned}
      </p>
    </ToolPage>
  );
}
