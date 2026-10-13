import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Run after a fixture Next build with STATIC_SHELL_BUILD=1.
async function readPage(route) {
  return readFile(`.next/server/app/${route}.html`, "utf8");
}

const publicRoutes = [
  "en",
  "en/discover",
  "en/privacy",
  "en/terms",
  "en/community-guidelines",
  "en/data-sources",
];
for (const route of publicRoutes) {
  const html = await readPage(route);
  const canonicals = [
    ...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"[^>]*>/g),
  ];
  assert.equal(canonicals.length, 1, `${route}: one canonical`);
  assert.equal(
    new URL(canonicals[0][1]).pathname,
    `/${route}`,
    `${route}: correct canonical`,
  );
  assert.match(
    html,
    /<meta name="description" content="[^"]+"/,
    `${route}: description`,
  );
  const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? "";
  assert.equal(
    title.split("BoardgameTaste").length - 1,
    1,
    `${route}: brand appears once`,
  );
}
const privateRoutes = [
  "home",
  "library",
  "plays",
  "plays/new",
  "recommendations",
  "profile",
  "settings",
  "moderation",
  "report",
  "onboarding",
  "auth/sign-in",
  "auth/sign-up",
];
for (const route of privateRoutes) {
  const html = await readPage(`en/${route}`);
  assert.match(
    html,
    /<meta name="robots" content="[^"]*noindex/,
    `${route}: noindex`,
  );
}
const shell = await readPage("en/app-shell");
assert.doesNotMatch(
  shell,
  /rel="canonical"/,
  "Shared fallback must not canonicalize game/profile pages to the homepage",
);
assert.doesNotMatch(
  shell,
  /<meta name="robots" content="[^"]*noindex/,
  "Public fallback must remain renderable by crawlers",
);
const sitemap = await readFile(".next/server/app/sitemap.xml.body", "utf8");
assert.doesNotMatch(sitemap, /anya-plays|<lastmod>/);
console.log(
  `SEO HTML verification passed: ${publicRoutes.length} public pages, ${privateRoutes.length} private pages, shared fallback and sitemap.`,
);
