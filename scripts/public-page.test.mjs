import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { build } from "esbuild";
import { Miniflare } from "miniflare";

let worker;
before(async () => {
  const bundle = await build({
    stdin: {
      contents: `import { publicPageResponse } from './src/edge/public-page.ts';
      export default { async fetch(request) {
        const input = await request.json();
        const asset = new Response('<html><head><title>Shell</title><meta name="robots" content="index, follow"><meta name="description" content="Shell"></head><body><div id="member-static-root" data-route="auto">Loading</div><script src="/member.js"></script></body></html>', {headers:{'content-type':'text/html','content-security-policy':"default-src 'self'"}});
        return publicPageResponse(new Request('https://example.com/en/games/12?tracking=1', {method:input.method || 'GET'}), 'https://example.com', asset, new Response(JSON.stringify(input.payload || {}), {status:input.status || 200}), input.kind || 'game');
      }};`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
  });
  worker = new Miniflare({
    workers: [
      {
        config: {
          name: "seo-test",
          type: "worker",
          compatibilityDate: "2026-08-26",
          manifest: {
            mainModule: "index.js",
            modules: {
              "index.js": { type: "esm", contents: bundle.outputFiles[0].text },
            },
          },
        },
      },
    ],
  });
});
after(async () => {
  await worker?.dispose();
});
async function render(input) {
  return worker.dispatchFetch("http://localhost", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

test("real edge rewriter renders escaped public content and unique metadata before JavaScript", async () => {
  const response = await render({
    payload: {
      data: {
        primaryName: '<img src=x onerror="alert(1)">',
        description: "A & B </p><script>bad()</script>",
      },
    },
  });
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.equal((html.match(/<title>/g) || []).length, 1);
  assert.equal((html.match(/name="description"/g) || []).length, 1);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<script>bad/);
  assert.match(html, /href="https:\/\/example.com\/en\/games\/12"/);
  assert.match(html, /src="\/member.js"/);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(
    response.headers.get("content-security-policy"),
    "default-src 'self'",
  );
});
test("missing pages and backend errors have accurate HTTP and indexing status", async () => {
  for (const status of [404, 503]) {
    const response = await render({ status });
    assert.equal(response.status, status);
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    if (status === 503) assert.equal(response.headers.get("retry-after"), "60");
  }
});
test("unlisted profiles remain noindex and public library links are crawlable", async () => {
  const response = await render({
    kind: "profile",
    payload: {
      data: {
        username: "player",
        displayName: "Player",
        bio: "Original bio",
        visibility: "unlisted",
        games: [{ bggId: 12, title: "Original game" }],
      },
    },
  });
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.match(await response.text(), /href="\/en\/games\/12"/);
});
test("pending catalog details remain indexable and HEAD is bodyless", async () => {
  const response = await render({
    status: 202,
    method: "HEAD",
    payload: { data: { primaryName: "Pending game" } },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-robots-tag"), "index, follow");
  assert.equal(await response.text(), "");
});
