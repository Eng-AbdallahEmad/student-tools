// npm run phone-test: builds the preview, makes the large images once, and
// serves both to a phone on the same Wi-Fi. README.md has the steps.
import { spawnSync } from "node:child_process";
import { networkInterfaces } from "node:os";

import { limitFolder, makeLimitImages } from "./make-limit-images.mjs";
import { serve } from "./static-server.mjs";

const port = 4190;

if (!process.argv.includes("--no-build")) {
  const { status } = spawnSync("node scripts/build-preview.mjs", {
    shell: true,
    stdio: "inherit",
  });
  if (status !== 0) process.exit(status ?? 1);
}
await makeLimitImages();
await serve("build-preview/client", port, [limitFolder]);

const addresses = Object.values(networkInterfaces())
  .flat()
  .filter(({ family, internal }) => family === "IPv4" && !internal)
  .map(({ address }) => address);
console.log("\nOpen one of these on the phone, on the same Wi-Fi:\n");
for (const address of addresses) {
  console.log(`  Limit test   http://${address}:${port}/limit-test`);
  console.log(
    `  The tool     http://${address}:${port}/ar/tools/image-compress\n`,
  );
}
console.log("Stop with Ctrl+C.");
