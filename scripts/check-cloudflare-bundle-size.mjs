import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const outputDirectory = path.resolve(process.argv[2] ?? ".wrangler-dry-run");
const guardrailBytes = Math.floor(2.75 * 1024 * 1024);

function uploadFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return uploadFiles(entryPath);
    if (
      entry.name.endsWith(".map") ||
      entry.name === "README.md" ||
      entry.name === "bundle-meta.json"
    ) {
      return [];
    }
    return [entryPath];
  });
}

const compressedBytes = uploadFiles(outputDirectory).reduce(
  (total, file) => total + gzipSync(readFileSync(file)).length,
  0,
);
const compressedMebibytes = compressedBytes / 1024 / 1024;

console.log(
  `Cloudflare Worker upload gzip size: ${compressedMebibytes.toFixed(2)} MiB`,
);
if (compressedBytes > guardrailBytes) {
  throw new Error(
    `Cloudflare bundle exceeds the 2.75 MiB project guardrail (${compressedMebibytes.toFixed(2)} MiB).`,
  );
}
