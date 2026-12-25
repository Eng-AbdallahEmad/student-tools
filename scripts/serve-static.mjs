// Usage: node scripts/serve-static.mjs <folder> <port>
import { serve } from "./static-server.mjs";

const [folder = "build/client", port = "4173"] = process.argv.slice(2);
await serve(folder, Number(port));
