import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { hashStaticArtifact } from "./static-artifact-hash.mjs";

test("artifact hash covers payload and canonical manifest metadata", async (context) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "bgt-artifact-hash-"));
  context.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(path.join(directory, "z"));
  await writeFile(path.join(directory, "z", "payload.txt"), "payload");

  const manifest = {
    version: 2,
    routes: ["/en"],
    provenance: {
      sourceCommit: "a".repeat(40),
      artifactSha256: "0".repeat(64),
    },
  };
  const first = await hashStaticArtifact({ outputRoot: directory, manifest });
  const digestOnlyChange = await hashStaticArtifact({
    outputRoot: directory,
    manifest: {
      ...manifest,
      provenance: { ...manifest.provenance, artifactSha256: "f".repeat(64) },
    },
  });
  const metadataChange = await hashStaticArtifact({
    outputRoot: directory,
    manifest: { ...manifest, routes: ["/", "/en"] },
  });

  assert.equal(first, digestOnlyChange);
  assert.notEqual(first, metadataChange);
  assert.match(first, /^[0-9a-f]{64}$/);
});

test("artifact hash normalizes manifest key order", async (context) => {
  const directory = await mkdtemp(
    path.join(os.tmpdir(), "bgt-artifact-order-"),
  );
  context.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(path.join(directory, "payload.txt"), "payload");

  const left = await hashStaticArtifact({
    outputRoot: directory,
    manifest: { version: 2, routes: ["/"], provenance: { schemaVersion: 1 } },
  });
  const right = await hashStaticArtifact({
    outputRoot: directory,
    manifest: { provenance: { schemaVersion: 1 }, routes: ["/"], version: 2 },
  });
  assert.equal(left, right);
});
