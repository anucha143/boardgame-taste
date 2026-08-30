import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve(process.cwd(), ".cloudflare-static-shell");
const port = Number(process.env.CLOUDFLARE_STATIC_PORT ?? 4174);
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml; charset=utf-8",
};

async function resolveRequest(rawUrl) {
  const requestPath = decodeURIComponent(
    new URL(rawUrl, "http://localhost").pathname,
  );
  const relativePath = requestPath.replace(/^\/+/, "");
  const candidates = requestPath.endsWith("/")
    ? [path.join(relativePath, "index.html")]
    : [relativePath, path.join(relativePath, "index.html")];

  for (const candidate of candidates) {
    const resolved = path.resolve(root, candidate);
    if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
      continue;
    }
    try {
      if ((await stat(resolved)).isFile()) return resolved;
    } catch {
      // Try the next static candidate.
    }
  }
  return path.join(root, "404.html");
}

createServer(async (request, response) => {
  try {
    const filePath = await resolveRequest(request.url ?? "/");
    response.statusCode = filePath.endsWith("404.html") ? 404 : 200;
    response.setHeader(
      "Content-Type",
      contentTypes[path.extname(filePath)] ?? "application/octet-stream",
    );
    createReadStream(filePath).pipe(response);
  } catch {
    response.statusCode = 500;
    response.end("Static server error");
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`Cloudflare static shell listening on http://127.0.0.1:${port}`);
});
