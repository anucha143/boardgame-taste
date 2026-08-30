import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const provenanceFileNames = new Set([
  "build-info.json",
  "static-shell-manifest.json",
]);

function compareUtf8(left, right) {
  return Buffer.compare(Buffer.from(left, "utf8"), Buffer.from(right, "utf8"));
}

function canonicalValue(value) {
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => compareUtf8(left, right))
        .map(([key, entry]) => [key, canonicalValue(entry)]),
    );
  }
  return value;
}

export function manifestWithoutArtifactDigest(manifest) {
  const provenance = { ...(manifest.provenance ?? {}) };
  delete provenance.artifactSha256;
  return { ...manifest, provenance };
}

export function canonicalManifestBytes(manifest) {
  return Buffer.from(
    JSON.stringify(canonicalValue(manifestWithoutArtifactDigest(manifest))),
    "utf8",
  );
}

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

function updateFramed(hash, bytes) {
  const value = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, "utf8");
  const length = Buffer.alloc(8);
  length.writeBigUInt64BE(BigInt(value.length));
  hash.update(length);
  hash.update(value);
}

export async function hashStaticArtifact({ outputRoot, manifest }) {
  const entries = [];
  for (const file of await filesUnder(outputRoot)) {
    const relative = path.relative(outputRoot, file).replaceAll(path.sep, "/");
    if (provenanceFileNames.has(relative)) continue;
    entries.push({ relative, content: await readFile(file) });
  }
  entries.push({
    relative: "static-shell-manifest.json",
    content: canonicalManifestBytes(manifest),
  });
  entries.sort((left, right) => compareUtf8(left.relative, right.relative));

  const hash = createHash("sha256");
  for (const entry of entries) {
    updateFramed(hash, entry.relative);
    updateFramed(hash, entry.content);
  }
  return hash.digest("hex");
}
