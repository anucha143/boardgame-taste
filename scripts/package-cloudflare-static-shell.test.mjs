import assert from "node:assert/strict";
import test from "node:test";

import {
  injectStaticClient,
  relocateStaticAssets,
  staticPublicAssets,
  staticRoutes,
  stripNextRuntime,
} from "./package-cloudflare-static-shell.mjs";

test("stripNextRuntime removes Next hydration code and external scripts", () => {
  const html = `<!doctype html><html><head>
    <link rel="preload" as="script" href="/_next/static/runtime.js">
    <script src="/_next/static/runtime.js"></script>
  </head><body>
    <script>self.__next_f=self.__next_f||[]</script>
    <script>self.__next_f.push([1,"private flight payload"])</script>
  </body></html>`;
  const result = stripNextRuntime(html);
  assert.doesNotMatch(result, /self\.__next_f/);
  assert.doesNotMatch(result, /<script[^>]+src=/);
  assert.doesNotMatch(result, /as="script"/);
});

test("stripNextRuntime preserves only the React streaming reveal helpers", () => {
  const html = `<script>$RB=[];$RV=function(){}</script>
    <script>$RC=function(){};$RC("B:0","S:0")</script>
    <script>requestAnimationFrame(function(){})</script>`;
  const result = stripNextRuntime(html);
  assert.match(result, /\$RB=\[\]/);
  assert.match(result, /\$RC=function/);
  assert.doesNotMatch(result, /requestAnimationFrame/);
});

test("relocateStaticAssets keeps static-shell assets out of the dynamic namespace", () => {
  const html = `<link rel="stylesheet" href="/_next/static/css/app.css"><img src="/_next/static/media/icon.svg">`;
  const result = relocateStaticAssets(html);
  assert.match(result, /\/_static-shell\/css\/app\.css/);
  assert.match(result, /\/_static-shell\/media\/icon\.svg/);
  assert.doesNotMatch(result, /\/_next\/static\//);
});

test("injectStaticClient adds only an immutable static-shell bundle", () => {
  const result = injectStaticClient(
    "<!doctype html><html><body><main>Discover</main></body></html>",
    "/_static-shell/client/discover-ABC123.js",
  );
  assert.match(
    result,
    /<script defer src="\/_static-shell\/client\/discover-ABC123\.js"><\/script>/,
  );
  assert.throws(
    () => injectStaticClient(result, "/_next/static/discover.js"),
    /Invalid static client source/,
  );
});

test("injectStaticClient accepts the shared auth shell bundle", () => {
  const result = injectStaticClient(
    "<!doctype html><html><body><main>Sign in</main></body></html>",
    "/_static-shell/client/auth-ABC123.js",
  );
  assert.match(result, /client\/auth-ABC123\.js/);
});

test("injectStaticClient accepts the public session-aware header bundle", () => {
  const result = injectStaticClient(
    "<!doctype html><html><body><header>Landing</header></body></html>",
    "/_static-shell/client/publicHeader-ABC123.js",
  );
  assert.match(result, /client\/publicHeader-ABC123\.js/);
});

test("public static pages use the session-aware header bundle", () => {
  assert.deepEqual(
    staticRoutes
      .filter(({ clientEntry }) => clientEntry === "publicHeader")
      .map(({ route }) => route),
    [
      "/en",
      "/en/community-guidelines",
      "/en/data-sources",
      "/en/privacy",
      "/en/terms",
    ],
  );
});

test("the static artifact includes every onboarding avatar preset", () => {
  assert.deepEqual(
    staticPublicAssets.filter((asset) => asset.startsWith("images/avatars/")),
    [
      "images/avatars/capybara-strategist.webp",
      "images/avatars/otter-explorer.webp",
      "images/avatars/owl-thinker.webp",
      "images/avatars/red-panda-host.webp",
      "images/avatars/tuxedo-cat-host.webp",
    ],
  );
});
