import { index, route, type RouteConfig } from "@react-router/dev/routes";

import { includePlannedTools, toolsWithPage } from "./tools/registry";

/** The tools that are built, live or not. */
const built = [
  "image-compress",
  "image-resize",
  "image-convert",
  "image-crop",
  "pdf-merge-split",
  "images-to-pdf",
];

export default [
  index("routes/entry.tsx"),
  route("404", "routes/not-found.tsx"),
  ...(includePlannedTools
    ? [route("limit-test", "routes/limit-test.tsx")]
    : []),
  route(":locale", "routes/locale.tsx", [
    index("routes/home.tsx"),
    // Each tool has its own file, so a phone loads the code of one tool only.
    ...toolsWithPage
      .filter(({ slug }) => built.includes(slug))
      .map(({ slug }) => route(`tools/${slug}`, `routes/tools/${slug}.tsx`)),
    // With ssr: false, the build rejects a loader on a route that no
    // prerendered page uses, so this one is only there when it is needed.
    ...(toolsWithPage.some(({ slug }) => !built.includes(slug))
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
