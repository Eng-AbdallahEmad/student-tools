import { index, route, type RouteConfig } from "@react-router/dev/routes";

import { includePlannedTools, toolsWithPage } from "./tools/registry";

export default [
  index("routes/entry.tsx"),
  route("404", "routes/not-found.tsx"),
  ...(includePlannedTools ? [route("limit-test", "routes/limit-test.tsx")] : []),
  route(":locale", "routes/locale.tsx", [
    index("routes/home.tsx"),
    // With ssr: false, the build rejects a loader on a route that no
    // prerendered page uses. That is the case until the first tool is live.
    ...(toolsWithPage.length > 0
      ? [route("tools/:slug", "routes/tool.tsx")]
      : []),
    ...(includePlannedTools
      ? [
          route(
            "tools/image-compress/preview/:state",
            "routes/tool-preview.tsx",
          ),
        ]
      : []),
  ]),
] satisfies RouteConfig;
