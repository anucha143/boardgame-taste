import assert from "node:assert/strict";
import test from "node:test";

import {
  createBuildProvenance,
  injectBuildMarker,
  normalizeCommitSha,
  resolveSourceCommit,
  resolveSourceTreeState,
} from "./build-provenance.mjs";
import {
  PRODUCT_BASELINE_COMMIT,
  REQUIRED_STATIC_ROUTES,
  assertStaticOutputProviderIndependent,
  assertStaticRouteContract,
} from "./cloudflare-product-parity-contract.mjs";

const sourceCommit = "a".repeat(40);
const artifactSha256 = "b".repeat(64);

test("normalizeCommitSha requires a complete Git identity", () => {
  assert.equal(
    normalizeCommitSha(` ${sourceCommit.toUpperCase()} `),
    sourceCommit,
  );
  assert.throws(() => normalizeCommitSha("a".repeat(8)), /full 40-character/);
  assert.throws(() => normalizeCommitSha("z".repeat(40)), /full 40-character/);
});

test("resolveSourceCommit verifies CI provenance against the checkout", async () => {
  const result = await resolveSourceCommit({
    projectRoot: "ignored",
    env: { GITHUB_SHA: sourceCommit },
    gitCommit: async () => sourceCommit,
  });
  assert.equal(result, sourceCommit);
  await assert.rejects(
    () =>
      resolveSourceCommit({
        projectRoot: "ignored",
        env: { GITHUB_SHA: "b".repeat(40) },
        gitCommit: async () => sourceCommit,
      }),
    /does not match checked-out commit/,
  );
});

test("resolveSourceCommit falls back to the checked-out Git commit", async () => {
  const result = await resolveSourceCommit({
    projectRoot: "project-root",
    env: {},
    gitCommit: async (projectRoot) => {
      assert.equal(projectRoot, "project-root");
      return `${sourceCommit}\n`;
    },
  });
  assert.equal(result, sourceCommit);
});

test("resolveSourceTreeState records tracked and untracked working-tree changes", async () => {
  assert.equal(
    await resolveSourceTreeState({
      projectRoot: "project-root",
      gitStatus: async () => "",
    }),
    "clean",
  );
  assert.equal(
    await resolveSourceTreeState({
      projectRoot: "project-root",
      gitStatus: async () => " M src/app/page.tsx\n",
    }),
    "dirty",
  );
});

test("createBuildProvenance records architecture, product baseline, and artifact", () => {
  assert.deepEqual(
    createBuildProvenance({
      sourceCommit,
      sourceTreeState: "clean",
      artifactSha256,
    }),
    {
      schemaVersion: 1,
      sourceCommit,
      sourceCommitShort: sourceCommit.slice(0, 8),
      sourceTreeState: "clean",
      architecture: "cloudflare-static-assets-thin-worker",
      architectureBaselineCommit: "98bb0c3a3c96913985f8c0e3e80373a75b75f12e",
      productBaselineCommit: PRODUCT_BASELINE_COMMIT,
      productParityStatus: "restoration-in-progress",
      artifactSha256,
    },
  );
});

test("injectBuildMarker exposes only public commit identities", () => {
  const result = injectBuildMarker(
    "<!doctype html><html><head><title>BoardgameTaste</title></head><body></body></html>",
    sourceCommit,
    "dirty",
  );
  assert.match(
    result,
    new RegExp(`name="boardgametaste-build" content="${sourceCommit}"`),
  );
  assert.match(result, new RegExp(PRODUCT_BASELINE_COMMIT));
  assert.match(result, /name="boardgametaste-source-tree" content="dirty"/);
  assert.throws(
    () =>
      injectBuildMarker("<html><body></body></html>", sourceCommit, "clean"),
    /missing <\/head>/,
  );
});

test("static route contract fails closed on shrinkage or duplicates", () => {
  assert.doesNotThrow(() => assertStaticRouteContract(REQUIRED_STATIC_ROUTES));
  assert.throws(
    () => assertStaticRouteContract(REQUIRED_STATIC_ROUTES.slice(1)),
    /Static route contract changed/,
  );
  assert.throws(
    () =>
      assertStaticRouteContract([
        ...REQUIRED_STATIC_ROUTES,
        REQUIRED_STATIC_ROUTES[0],
      ]),
    /Static route contract changed/,
  );
});

for (const [source, description] of [
  ['<img src="/_next/image?url=cover.jpg">', "/_next/image"],
  ['fetch("https://boardgame-taste.vercel.app/api")', "vercel.app"],
  ['fetch("https://api.vercel.com/v1")', "vercel.com"],
  ['fetch("//preview.vercel.app/api")', "protocol-relative Vercel host"],
  ['const upstream = "preview.vercel.app/api"', "bare Vercel host"],
  ["<loc>https://preview.vercel.app/en</loc>", "sitemap.xml Vercel host"],
  ['const upstream = "https://preview.vercel.app"', "gateway Vercel origin"],
  ['headers.set("x-vercel-protection-bypass", token)', "x-vercel"],
  ["VERCEL_AUTOMATION_BYPASS_SECRET", "bypass secret"],
]) {
  test(`static provider guard rejects ${description}`, () => {
    assert.throws(
      () => assertStaticOutputProviderIndependent(source, description),
      /Vercel or Next image dependency/,
    );
  });
}

test("static provider guard accepts Cloudflare and direct BGG assets", () => {
  assert.doesNotThrow(() =>
    assertStaticOutputProviderIndependent(
      '<script src="/_static-shell/client/member.js"></script><img src="https://cf.geekdo-images.com/cover.jpg">',
      "fixture",
    ),
  );
  assert.doesNotThrow(() =>
    assertStaticOutputProviderIndependent(
      'fetch("https://notvercel.app.example/api")',
      "hostname boundary fixture",
    ),
  );
});
