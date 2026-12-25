import { rename, rm } from "node:fs/promises";
import { join } from "node:path";

import type { Config } from "@react-router/dev/config";

import { publicPaths } from "./app/site/public-paths";
import { previewPaths } from "./app/tools/image-compress/preview/states";
import { includePlannedTools, toolsWithPage } from "./app/tools/registry";

export default {
  ssr: false,
  // The test-only preview build must never overwrite the real one.
  buildDirectory: includePlannedTools ? "build-preview" : "build",
  prerender: [
    "/",
    "/404",
    ...publicPaths(toolsWithPage),
    ...(includePlannedTools ? ["/limit-test", ...previewPaths()] : []),
  ],

  async buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, "client");
    // Static hosts look for /404.html and serve it with status 404.
    await rename(join(client, "404", "index.html"), join(client, "404.html"));
    await rm(join(client, "404"), { recursive: true });
    // Without this file, no host can answer an unknown URL with status 200.
    await rm(join(client, "__spa-fallback.html"));
  },
} satisfies Config;
