// Serves a build folder the way a static host does, including a real 404.
// Usage: node scripts/serve-static.mjs <folder> <port>
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const [folder = "build/client", port = "4173"] = process.argv.slice(2);
const root = resolve(folder);

const types = {
  ".css": "text/css; charset=utf-8",
  ".data": "text/x-script; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
};

async function findFile(pathname) {
  const path = resolve(join(root, pathname));
  if (path !== root && !path.startsWith(root + sep)) return null;
  for (const candidate of [path, join(path, "index.html")]) {
    const info = await stat(candidate).catch(() => null);
    if (info?.isFile()) return candidate;
  }
  return null;
}

createServer(async (request, response) => {
  let file = null;
  try {
    const { pathname } = new URL(request.url, "http://localhost");
    file = await findFile(decodeURIComponent(pathname));
  } catch {
    // A malformed URL is answered as not found.
  }
  const served = file ?? join(root, "404.html");
  response.writeHead(file ? 200 : 404, {
    "Content-Type": types[extname(served)] ?? "application/octet-stream",
  });
  response.end(await readFile(served));
}).listen(Number(port), () => {
  console.log(`Serving ${folder} at http://localhost:${port}`);
});
