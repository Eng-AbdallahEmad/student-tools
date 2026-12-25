import { defineConfig } from "@playwright/test";

import { previewUrl, siteUrl } from "./e2e/servers";

const serve = (folder: string, url: string) => ({
  command: `node scripts/serve-static.mjs ${folder} ${new URL(url).port}`,
  url,
  reuseExistingServer: false,
});

// Tests run on the built files, so build both variants first (npm run check).
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: siteUrl, channel: "chrome" },
  webServer: [
    serve("build/client", siteUrl),
    serve("build-preview/client", previewUrl),
  ],
});
