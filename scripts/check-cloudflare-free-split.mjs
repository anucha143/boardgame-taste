import { gzipSync } from "node:zlib";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const staticRoot = path.join(projectRoot, ".cloudflare-static-shell");
const gatewayPath = path.join(
  projectRoot,
  ".wrangler-free-gateway",
  "cloudflare-free-gateway.js",
);
const manifestPath = path.join(staticRoot, "static-shell-manifest.json");
const gatewayGzipLimit = 32 * 1024;
const staticAssetLimit = 5 * 1024 * 1024;

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const resolved = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await filesUnder(resolved)));
    else files.push(resolved);
  }
  return files;
}

const gateway = await readFile(gatewayPath);
const gatewayGzipBytes = gzipSync(gateway).byteLength;
if (gatewayGzipBytes > gatewayGzipLimit) {
  throw new Error(
    `Free gateway gzip ${gatewayGzipBytes} exceeds ${gatewayGzipLimit} byte guardrail`,
  );
}

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
if (
  manifest.runtime !== "static-assets" ||
  manifest.nextClientRuntime !== false
) {
  throw new Error(
    "Static shell manifest does not disable the Next client runtime",
  );
}
if (!Array.isArray(manifest.routes) || manifest.routes.length < 5) {
  throw new Error("Static shell route allowlist unexpectedly shrank");
}

const staticFiles = await filesUnder(staticRoot);
let staticBytes = 0;
for (const file of staticFiles) staticBytes += (await stat(file)).size;
if (staticBytes > staticAssetLimit) {
  throw new Error(
    `Static shell ${staticBytes} bytes exceeds ${staticAssetLimit} byte guardrail`,
  );
}

console.log(
  JSON.stringify({
    gateway: {
      rawBytes: gateway.byteLength,
      gzipBytes: gatewayGzipBytes,
      gzipLimitBytes: gatewayGzipLimit,
    },
    staticAssets: {
      files: staticFiles.length,
      bytes: staticBytes,
      limitBytes: staticAssetLimit,
      routes: manifest.routes.length,
    },
  }),
);
