import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const bundle = await build({
  entryPoints: ["src/edge/sitemap.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { catalogSitemap } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`
);
const request = (path) => new Request(`https://example.com${path}`);
const snapshots = () =>
  Response.json([{ id: "active", distinct_id_count: 2001 }]);
test("sitemap index includes static pages and every bounded catalog page", async () => {
  const response = await catalogSitemap(
    request("/sitemap.xml"),
    "https://example.com",
    async () => snapshots(),
    async () => new Response(),
  );
  const xml = await response.text();
  assert.equal((xml.match(/<sitemap>/g) || []).length, 4);
  assert.match(xml, /\/sitemaps\/games\/2.xml/);
  assert.doesNotMatch(xml, /\/u\/|lastmod/);
});
test("catalog pages use the active snapshot and stable ordered pagination", async () => {
  let query;
  const response = await catalogSitemap(
    request("/sitemaps/games/1.xml"),
    "https://example.com",
    async (path) => {
      if (path.includes("bgg_catalog_snapshots")) return snapshots();
      query = new URL(path, "https://db.example");
      return Response.json([{ bgg_id: 12 }]);
    },
    async () => new Response(),
  );
  assert.equal(query.searchParams.get("snapshot_id"), "eq.active");
  assert.equal(query.searchParams.get("offset"), "1000");
  assert.equal(query.searchParams.get("limit"), "1000");
  assert.equal(query.searchParams.get("order"), "bgg_id.asc");
  assert.match(await response.text(), /https:\/\/example.com\/en\/games\/12/);
});
test("out-of-range pages are 404 and DB failures are 503 instead of empty sitemaps", async () => {
  assert.equal(
    (
      await catalogSitemap(
        request("/sitemaps/games/3.xml"),
        "https://example.com",
        async () => snapshots(),
        async () => new Response(),
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await catalogSitemap(
        request("/sitemap.xml"),
        "https://example.com",
        async () => new Response("", { status: 503 }),
        async () => new Response(),
      )
    ).status,
    503,
  );
});
