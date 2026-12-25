// Test-only build in build-preview/ where unfinished tools have pages too.
// Never deploy it.
import { spawnSync } from "node:child_process";

const { status } = spawnSync("npx react-router build", {
  shell: true,
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "production",
    INCLUDE_PLANNED_TOOLS: "true",
    VITE_AD_PLACEHOLDERS: "true",
    VITE_PREVIEW_LINKS: "true",
  },
});
process.exit(status ?? 1);
