import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import {
  createBuildProvenance,
  injectBuildMarker,
  resolveSourceCommit,
  resolveSourceTreeState,
} from "./build-provenance.mjs";
import { assertNoConfiguredServerSecretValues } from "./cloudflare-static-build-env.mjs";
import { assertStaticRouteContract } from "./cloudflare-product-parity-contract.mjs";
import { hashStaticArtifact } from "./static-artifact-hash.mjs";
import { validateCloudflareStaticPublicEnv } from "./validate-cloudflare-static-public-env.mjs";

export const staticRoutes = [
  { route: "/en", source: "en.html", clientEntry: "publicHeader" },
  {
    route: "/en/community-guidelines",
    source: "en/community-guidelines.html",
    clientEntry: "publicHeader",
  },
  {
    route: "/en/data-sources",
    source: "en/data-sources.html",
    clientEntry: "publicHeader",
  },
  {
    route: "/en/discover",
    source: "en/discover.html",
    clientEntry: "discover",
  },
  {
    route: "/en/auth/sign-in",
    source: "en/auth/sign-in.html",
    clientEntry: "auth",
  },
  {
    route: "/en/auth/sign-up",
    source: "en/auth/sign-up.html",
    clientEntry: "auth",
  },
  {
    route: "/en/auth/callback",
    source: "en/auth/callback-shell.html",
    clientEntry: "authCallback",
  },
  {
    route: "/en/auth/mfa",
    source: "en/auth/mfa-shell.html",
    clientEntry: "authMfa",
  },
  { route: "/en/home", source: "en/home.html", clientEntry: "member" },
  {
    route: "/en/library",
    source: "en/library.html",
    clientEntry: "member",
  },
  { route: "/en/plays", source: "en/plays.html", clientEntry: "member" },
  {
    route: "/en/plays/new",
    source: "en/plays/new.html",
    clientEntry: "member",
  },
  {
    route: "/en/recommendations",
    source: "en/recommendations.html",
    clientEntry: "member",
  },
  {
    route: "/en/profile",
    source: "en/profile.html",
    clientEntry: "member",
  },
  {
    route: "/en/settings",
    source: "en/settings.html",
    clientEntry: "member",
  },
  {
    route: "/en/onboarding",
    source: "en/onboarding.html",
    clientEntry: "member",
  },
  {
    route: "/en/moderation",
    source: "en/moderation.html",
    clientEntry: "member",
  },
  {
    route: "/en/report",
    source: "en/report.html",
    clientEntry: "member",
  },
  { route: "/", source: "en/app-shell.html", clientEntry: "member" },
  {
    route: "/en/privacy",
    source: "en/privacy.html",
    clientEntry: "publicHeader",
  },
  {
    route: "/en/terms",
    source: "en/terms.html",
    clientEntry: "publicHeader",
  },
];

const metadataRoutes = [
  { output: "icon.svg", source: "icon.svg.body" },
  { output: "manifest.webmanifest", source: "manifest.webmanifest.body" },
  { output: "robots.txt", source: "robots.txt.body" },
  { output: "sitemap.xml", source: "sitemap.xml.body" },
];

export const staticPublicAssets = [
  "powered-by-bgg.svg",
  "images/avatars/capybara-strategist.webp",
  "images/avatars/otter-explorer.webp",
  "images/avatars/owl-thinker.webp",
  "images/avatars/red-panda-host.webp",
  "images/avatars/tuxedo-cat-host.webp",
];

const inlineScriptPattern =
  /<script(?<attributes>[^>]*)>(?<body>[\s\S]*?)<\/script>/gi;
const externalScriptPattern =
  /<script\b[^>]*\bsrc=(?:"[^"]*"|'[^']*')[^>]*><\/script>/gi;
const scriptPreloadPattern =
  /<link\b(?=[^>]*\brel=["'](?:preload|modulepreload)["'])(?=[^>]*\bas=["']script["'])[^>]*>/gi;

export function stripNextRuntime(html) {
  return html
    .replace(scriptPreloadPattern, "")
    .replace(externalScriptPattern, "")
    .replace(inlineScriptPattern, (full, _attributes, body) => {
      const keepStreamingReveal =
        body.includes("$RB=[]") || body.includes("$RC=function");
      return keepStreamingReveal ? full : "";
    });
}

export function relocateStaticAssets(html) {
  return html.replaceAll("/_next/static/", "/_static-shell/");
}

function scriptHashes(html) {
  return [...html.matchAll(inlineScriptPattern)]
    .filter((match) => !/\bsrc=/i.test(match.groups?.attributes ?? ""))
    .map((match) =>
      createHash("sha256")
        .update(match.groups?.body ?? "")
        .digest("base64"),
    );
}

export function injectStaticClient(html, source) {
  if (!source.startsWith("/_static-shell/client/") || !source.endsWith(".js")) {
    throw new Error(`Invalid static client source: ${source}`);
  }
  if (!html.includes("</body>")) {
    throw new Error("Static client document is missing </body>.");
  }
  return html.replace(
    "</body>",
    `<script defer src="${source}"></script></body>`,
  );
}

function routeOutputPath(outputRoot, route) {
  return path.join(outputRoot, route.slice(1), "index.html");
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

function securityHeaders(hashes, supabaseOrigin) {
  const scriptSources = ["'self'", ...hashes.map((hash) => `'sha256-${hash}'`)];
  const connectSources = [
    "'self'",
    ...(supabaseOrigin ? [supabaseOrigin] : []),
  ];
  const imageSources = [
    "'self'",
    "data:",
    "blob:",
    "https://cf.geekdo-images.com",
    "https://boardgamegeek.com",
    ...(supabaseOrigin ? [supabaseOrigin] : []),
  ];
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    `img-src ${imageSources.join(" ")}`,
    `connect-src ${connectSources.join(" ")}`,
    "upgrade-insecure-requests",
  ].join("; ");

  return `/*
  Content-Security-Policy: ${csp}
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-site
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY

/*.html
  Cache-Control: public, max-age=0, must-revalidate

/build-info.json
  Cache-Control: no-store

/static-shell-manifest.json
  Cache-Control: no-store

/_static-shell/*
  Cache-Control: public, max-age=31536000, immutable

/images/avatars/*
  Cache-Control: public, max-age=31536000, immutable
`;
}

function redirects() {
  return `/ /en 307
/th /en 308
/th/* /en/:splat 308
`;
}

export async function packageCloudflareStaticShell({ projectRoot }) {
  const publicEnv = validateCloudflareStaticPublicEnv();
  const sourceCommit = await resolveSourceCommit({ projectRoot });
  const sourceTreeState = await resolveSourceTreeState({ projectRoot });
  assertStaticRouteContract(staticRoutes.map(({ route }) => route));
  const nextRoot = path.join(projectRoot, ".next");
  const serverApp = path.join(nextRoot, "server", "app");
  const staticClientRoot = path.join(projectRoot, ".cloudflare-static-clients");
  const staticClientManifest = JSON.parse(
    await readFile(path.join(staticClientRoot, "manifest.json"), "utf8"),
  );
  const outputRoot = path.join(projectRoot, ".cloudflare-static-shell");
  await rm(outputRoot, { recursive: true, force: true });
  await mkdir(outputRoot, { recursive: true });

  const allHashes = new Set();
  const clientShells = {};
  for (const entry of staticRoutes) {
    const sourcePath = path.join(serverApp, ...entry.source.split("/"));
    const rawHtml = await readFile(sourcePath, "utf8");
    let html = injectBuildMarker(
      relocateStaticAssets(stripNextRuntime(rawHtml)),
      sourceCommit,
      sourceTreeState,
    );
    if (html.includes("self.__next_f") || /<script\b[^>]*\bsrc=/i.test(html)) {
      throw new Error(`Next runtime remained in packaged route ${entry.route}`);
    }
    if (html.includes("/_next/")) {
      throw new Error(`Dynamic Next asset remained in ${entry.route}`);
    }
    for (const hash of scriptHashes(html)) allHashes.add(hash);
    if (entry.clientEntry) {
      const filename = staticClientManifest.entries?.[entry.clientEntry];
      if (!/^[a-z0-9][a-z0-9_-]*\.js$/i.test(filename ?? "")) {
        throw new Error(`Static client entry is invalid: ${entry.clientEntry}`);
      }
      const clientSource = `/_static-shell/client/${filename}`;
      html = injectStaticClient(html, clientSource);
      clientShells[entry.route] = clientSource;
    }
    const outputPath = routeOutputPath(outputRoot, entry.route);
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, html, "utf8");
  }

  const notFound = injectBuildMarker(
    relocateStaticAssets(
      stripNextRuntime(
        await readFile(path.join(serverApp, "_not-found.html"), "utf8"),
      ),
    ),
    sourceCommit,
    sourceTreeState,
  );
  for (const hash of scriptHashes(notFound)) allHashes.add(hash);
  await writeFile(path.join(outputRoot, "404.html"), notFound, "utf8");

  for (const entry of metadataRoutes) {
    await cp(
      path.join(serverApp, entry.source),
      path.join(outputRoot, entry.output),
    );
  }
  for (const asset of staticPublicAssets) {
    const destination = path.join(outputRoot, ...asset.split("/"));
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(
      path.join(projectRoot, "public", ...asset.split("/")),
      destination,
    );
  }
  const staticClientDestination = path.join(
    outputRoot,
    "_static-shell",
    "client",
  );
  await mkdir(staticClientDestination, { recursive: true });
  for (const source of new Set(Object.values(clientShells))) {
    const filename = path.basename(source);
    await cp(
      path.join(staticClientRoot, filename),
      path.join(staticClientDestination, filename),
    );
  }
  for (const directory of ["css", "media"]) {
    const destination = path.join(outputRoot, "_static-shell", directory);
    await cp(path.join(nextRoot, "static", directory), destination, {
      recursive: true,
    });
    if (directory === "css") {
      for (const cssFile of await filesUnder(destination)) {
        const css = relocateStaticAssets(await readFile(cssFile, "utf8"));
        await writeFile(cssFile, css, "utf8");
      }
    }
  }

  const hashes = [...allHashes].sort();
  const headers = securityHeaders(hashes, publicEnv.supabaseOrigin);
  if (!headers.includes(`connect-src 'self' ${publicEnv.supabaseOrigin}`)) {
    throw new Error("Static CSP is missing the validated Supabase origin.");
  }
  await writeFile(path.join(outputRoot, "_headers"), headers, "utf8");
  await writeFile(path.join(outputRoot, "_redirects"), redirects(), "utf8");

  for (const file of await filesUnder(outputRoot)) {
    assertNoConfiguredServerSecretValues(
      await readFile(file),
      process.env,
      `Static output ${path.relative(outputRoot, file)}`,
    );
  }

  const provisionalProvenance = createBuildProvenance({
    sourceCommit,
    sourceTreeState,
    artifactSha256: "0".repeat(64),
  });
  const baseManifest = {
    version: 2,
    features: {
      phase3Presentation: publicEnv.phase3PresentationEnabled,
    },
    routes: staticRoutes.map(({ route }) => route),
    runtime: "static-assets",
    nextClientRuntime: false,
    clientShells,
    inlineScriptHashes: hashes,
    provenance: provisionalProvenance,
  };
  const artifactSha256 = await hashStaticArtifact({
    outputRoot,
    manifest: baseManifest,
  });
  const provenance = createBuildProvenance({
    sourceCommit,
    sourceTreeState,
    artifactSha256,
  });
  const manifest = { ...baseManifest, provenance };
  await writeFile(
    path.join(outputRoot, "static-shell-manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
  await writeFile(
    path.join(outputRoot, "build-info.json"),
    `${JSON.stringify(provenance, null, 2)}\n`,
    "utf8",
  );

  return {
    outputRoot,
    routes: staticRoutes.map(({ route }) => route),
    clientShells,
    inlineScriptHashes: hashes,
    provenance,
  };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const projectRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
  );
  const result = await packageCloudflareStaticShell({ projectRoot });
  console.log(
    `Static shell packaged at ${result.outputRoot} (${result.routes.length} routes, commit ${result.provenance.sourceCommitShort}, artifact ${result.provenance.artifactSha256.slice(0, 12)})`,
  );
}
