// Serves a build folder the way a static host does, including a real 404.
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const types = {
  ".css": "text/css; charset=utf-8",
  ".data": "text/x-script; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

async function findFile(root, pathname) {
  const path = resolve(join(root, pathname));
  if (path !== root && !path.startsWith(root + sep)) return null;
  for (const candidate of [path, join(path, "index.html")]) {
    const info = await stat(candidate).catch(() => null);
    if (info?.isFile()) return candidate;
  }
  return null;
}

/** Folders in `extra` are served under their own name, beside the build. */
export function serve(folder, port, extra = []) {
  const root = resolve(folder);
  const server = createServer(async (request, response) => {
    let file = null;
    try {
      const { pathname } = new URL(request.url, "http://localhost");
      const path = decodeURIComponent(pathname);
      const other = extra.find((name) => path.startsWith(`/${name}/`));
      file = other
        ? await findFile(resolve(other), path.slice(other.length + 1))
        : await findFile(root, path);
    } catch {
      // A malformed URL is answered as not found.
    }
    const served = file ?? join(root, "404.html");
    response.writeHead(file ? 200 : 404, {
      "Content-Type": types[extname(served)] ?? "application/octet-stream",
    });
    response.end(await readFile(served));
  });
  return new Promise((done) => {
    server.listen(port, () => {
      console.log(`Serving ${folder} at http://localhost:${port}`);
      done(server);
    });
  });
}
