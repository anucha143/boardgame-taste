import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { build } from "esbuild";
import { Miniflare } from "miniflare";

let worker;
before(async () => {
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
    import gateway from './cloudflare-free-gateway.ts';
    globalThis.fetch = async (input, init) => {
      const path = new URL(input).pathname;
      if (path.endsWith('/get_public_profile_v6')) {
        if (new Headers(init.headers).get('authorization')) throw new Error('Session leaked into HTML request');
        const {p_username} = JSON.parse(init.body);
        return Response.json(p_username === 'missing' ? null : { username:'player', displayName:'Original player', bio:'Original bio', visibility:'public', games:[], recentPlays:[] });
      }
      if (path.endsWith('/consume_api_rate_limit')) return Response.json(true);
      if (path.endsWith('/games') || path.endsWith('/bgg_catalog_snapshots')) return Response.json([]);
      throw new Error('Unexpected upstream request: ' + path);
    };
    export default { fetch(request) { return gateway.fetch(request, {
      PUBLIC_SITE_URL:'https://example.com', SUPABASE_URL:'https://db.example',
      SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test', SUPABASE_SERVICE_ROLE_KEY:'sb_secret_test', RATE_LIMIT_SECRET:'test-limit',
      ASSETS: {fetch:async () => new Response('<html><head><title>Shell</title></head><body><div id="member-static-root">Loading</div></body></html>', {headers:{'content-type':'text/html'}})}
    }); }};
  `,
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
          name: "gateway-test",
          type: "worker",
          compatibilityDate: "2026-08-26",
          manifest: {
            mainModule: "index.js",
            modules: {
              "index.js": { type: "esm", contents: result.outputFiles[0].text },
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

test("gateway uses the anonymous projection even when a page request carries a session", async () => {
  const response = await worker.dispatchFetch(
    "https://example.com/en/u/player",
    {
      headers: {
        authorization: "Bearer private-session",
        cookie: "session=private-session",
      },
    },
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Original player/);
  assert.match(html, /Original bio/);
  assert.doesNotMatch(html, /private-session/);
});
test("gateway returns 404 for missing games/profiles without waiting for browser rendering", async () => {
  for (const path of ["/en/u/missing", "/en/games/12", "/en/games/invalid"]) {
    const response = await worker.dispatchFetch(`https://example.com${path}`);
    assert.equal(response.status, 404, path);
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  }
});
