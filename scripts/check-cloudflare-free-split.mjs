import { gzipSync } from "node:zlib";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import {
  CLOUDFLARE_ARCHITECTURE_BASELINE_COMMIT,
  PRODUCT_BASELINE_COMMIT,
  PRODUCT_PARITY_STATUS,
  assertStaticOutputProviderIndependent,
  assertStaticRouteContract,
} from "./cloudflare-product-parity-contract.mjs";
import { hashStaticArtifact } from "./static-artifact-hash.mjs";

const projectRoot = process.cwd();
const staticRoot = path.join(projectRoot, ".cloudflare-static-shell");
const gatewayPath = path.join(
  projectRoot,
  ".wrangler-free-gateway",
  "cloudflare-free-gateway.js",
);
const manifestPath = path.join(staticRoot, "static-shell-manifest.json");
const buildInfoPath = path.join(staticRoot, "build-info.json");
const gatewayGzipLimit = 32 * 1024;
const staticAssetLimit = 5 * 1024 * 1024;
const staticAssetReserve = 192 * 1024;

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

const gateway = await readFile(gatewayPath);
const gatewaySource = gateway.toString("utf8");
const gatewayGzipBytes = gzipSync(gateway).byteLength;
if (gatewayGzipBytes > gatewayGzipLimit) {
  throw new Error(
    `Free gateway gzip ${gatewayGzipBytes} exceeds ${gatewayGzipLimit} byte guardrail`,
  );
}
assertStaticOutputProviderIndependent(gatewaySource, "Free gateway");

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
if (
  manifest.version !== 2 ||
  manifest.runtime !== "static-assets" ||
  manifest.nextClientRuntime !== false
) {
  throw new Error(
    "Static shell manifest does not disable the Next client runtime",
  );
}
assertStaticRouteContract(manifest.routes);

const buildInfo = JSON.parse(await readFile(buildInfoPath, "utf8"));
const provenance = manifest.provenance;
if (
  !provenance ||
  JSON.stringify(provenance) !== JSON.stringify(buildInfo) ||
  provenance.schemaVersion !== 1 ||
  !/^[0-9a-f]{40}$/.test(provenance.sourceCommit ?? "") ||
  provenance.sourceCommitShort !== provenance.sourceCommit.slice(0, 8) ||
  !["clean", "dirty"].includes(provenance.sourceTreeState) ||
  provenance.architecture !== "cloudflare-static-assets-thin-worker" ||
  provenance.architectureBaselineCommit !==
    CLOUDFLARE_ARCHITECTURE_BASELINE_COMMIT ||
  provenance.productBaselineCommit !== PRODUCT_BASELINE_COMMIT ||
  provenance.productParityStatus !== PRODUCT_PARITY_STATUS ||
  !/^[0-9a-f]{64}$/.test(provenance.artifactSha256 ?? "")
) {
  throw new Error("Static shell provenance is missing or inconsistent");
}
if (process.env.CI === "true" && provenance.sourceTreeState !== "clean") {
  throw new Error("CI static artifact was built from a dirty source tree");
}

async function assertBuildMarker(filePath, description) {
  const html = await readFile(filePath, "utf8");
  if (
    !html.includes(
      `name="boardgametaste-build" content="${provenance.sourceCommit}"`,
    ) ||
    !html.includes(
      `name="boardgametaste-source-tree" content="${provenance.sourceTreeState}"`,
    ) ||
    !html.includes(
      `name="boardgametaste-product-baseline" content="${PRODUCT_BASELINE_COMMIT}"`,
    )
  ) {
    throw new Error(`${description} is missing its build marker`);
  }
  assertStaticOutputProviderIndependent(html, description);
}

for (const route of manifest.routes) {
  await assertBuildMarker(
    path.join(staticRoot, route.slice(1), "index.html"),
    `Static route ${route}`,
  );
}
await assertBuildMarker(path.join(staticRoot, "404.html"), "Static 404 page");
const landingHtml = await readFile(
  path.join(staticRoot, "en", "index.html"),
  "utf8",
);
if (manifest.features?.phase3Presentation === true) {
  if (
    !landingHtml.includes('id="landing-static-client-root"') ||
    !landingHtml.includes('id="landing-actions-static-root"') ||
    !landingHtml.includes('id="landing-preview-static-root"') ||
    !landingHtml.includes("Find the right board game for your group") ||
    !landingHtml.includes('href="/en/auth/sign-up"') ||
    !landingHtml.includes("Create your profile") ||
    landingHtml.includes('href="/en/profile">Profile</a>') ||
    landingHtml.includes("Anya · @anya-plays")
  ) {
    throw new Error(
      "Landing static document is missing the Phase 3 presentation",
    );
  }
} else if (
  landingHtml.includes('id="landing-static-client-root"') ||
  landingHtml.includes('id="landing-preview-static-root"') ||
  !landingHtml.includes("Show what you love to play") ||
  !landingHtml.includes("Anya · @anya-plays")
) {
  throw new Error(
    "Landing static document is missing the rollback presentation",
  );
}
const signInHtml = await readFile(
  path.join(staticRoot, "en", "auth", "sign-in", "index.html"),
  "utf8",
);
if (
  manifest.features?.phase3Presentation === true
    ? !signInHtml.includes("Your board game life, all in one place.") ||
      signInHtml.includes(
        "Turn the games you love into a profile worth sharing.",
      )
    : !signInHtml.includes(
        "Turn the games you love into a profile worth sharing.",
      ) || signInHtml.includes("Your board game life, all in one place.")
) {
  throw new Error("Auth static document does not match the presentation flag");
}
const discoverClient = manifest.clientShells?.["/en/discover"];
if (
  typeof discoverClient !== "string" ||
  !discoverClient.startsWith("/_static-shell/client/") ||
  !discoverClient.endsWith(".js")
) {
  throw new Error("Discover static client bundle is missing from the manifest");
}
if (manifest.clientShells?.["/en"] !== discoverClient) {
  throw new Error("Landing must share the public session runtime");
}

const authSignInClient = manifest.clientShells?.["/en/auth/sign-in"];
const authSignUpClient = manifest.clientShells?.["/en/auth/sign-up"];
const authCallbackClient = manifest.clientShells?.["/en/auth/callback"];
const authMfaClient = manifest.clientShells?.["/en/auth/mfa"];
if (
  typeof authSignInClient !== "string" ||
  authSignInClient !== authSignUpClient ||
  !authSignInClient.startsWith("/_static-shell/client/") ||
  !authSignInClient.endsWith(".js")
) {
  throw new Error("Auth static client bundle is missing from the manifest");
}
if (
  typeof authCallbackClient !== "string" ||
  typeof authMfaClient !== "string" ||
  authCallbackClient === authMfaClient
) {
  throw new Error("Auth callback or MFA static bundle is missing");
}

const discoverClientPath = path.join(
  staticRoot,
  ...discoverClient.split("/").filter(Boolean),
);
const discoverClientSource = await readFile(discoverClientPath, "utf8");
if (
  discoverClientSource.includes("process.env.NEXT_PUBLIC_") ||
  discoverClientSource.includes("/_next/") ||
  discoverClientSource.includes("VERCEL_AUTOMATION_BYPASS_SECRET") ||
  discoverClientSource.includes("SUPABASE_SERVICE_ROLE_KEY")
) {
  throw new Error(
    "Discover static client contains a dynamic Next path or server-only secret name",
  );
}

const authClientPath = path.join(
  staticRoot,
  ...authSignInClient.split("/").filter(Boolean),
);
const authClientSource = await readFile(authClientPath, "utf8");
if (
  authClientSource.includes("process.env.NEXT_PUBLIC_") ||
  authClientSource.includes("/_next/") ||
  authClientSource.includes("/api/auth/password") ||
  /\/api\/auth\/oauth(?!-consent)/.test(authClientSource) ||
  authClientSource.includes("/api/auth/resend-confirmation") ||
  authClientSource.includes("VERCEL_AUTOMATION_BYPASS_SECRET") ||
  authClientSource.includes("SUPABASE_SERVICE_ROLE_KEY")
) {
  throw new Error(
    "Auth static client contains a dynamic auth proxy, Next path, or server-only secret name",
  );
}

for (const authFlowClient of [authCallbackClient, authMfaClient]) {
  const source = await readFile(
    path.join(staticRoot, ...authFlowClient.split("/").filter(Boolean)),
    "utf8",
  );
  if (
    source.includes("process.env.NEXT_PUBLIC_") ||
    source.includes("/_next/") ||
    source.includes("VERCEL_AUTOMATION_BYPASS_SECRET") ||
    source.includes("SUPABASE_SERVICE_ROLE_KEY")
  ) {
    throw new Error("Auth flow bundle contains a server-only dependency");
  }
}

const memberRoutes = [
  "/",
  "/en/home",
  "/en/library",
  "/en/plays",
  "/en/plays/new",
  "/en/recommendations",
  "/en/profile",
  "/en/settings",
  "/en/onboarding",
  "/en/moderation",
  "/en/report",
];
const memberClient = manifest.clientShells?.[memberRoutes[0]];
if (
  typeof memberClient !== "string" ||
  !memberRoutes.every(
    (route) => manifest.clientShells?.[route] === memberClient,
  )
) {
  throw new Error("Member static client bundle is missing from the manifest");
}
const memberClientPath = path.join(
  staticRoot,
  ...memberClient.split("/").filter(Boolean),
);
const memberClientSource = await readFile(memberClientPath, "utf8");
if (
  memberClientSource.includes("process.env.NEXT_PUBLIC_") ||
  memberClientSource.includes("/_next/") ||
  memberClientSource.includes("/api/me/state") ||
  memberClientSource.includes("/api/me/export") ||
  memberClientSource.includes("VERCEL_AUTOMATION_BYPASS_SECRET") ||
  memberClientSource.includes("SUPABASE_SERVICE_ROLE_KEY")
) {
  throw new Error(
    "Member static client contains a compatibility state proxy, Next path, or server-only secret name",
  );
}

const staticFiles = await filesUnder(staticRoot);
let staticBytes = 0;
for (const file of staticFiles) staticBytes += (await stat(file)).size;
if (staticBytes > staticAssetLimit) {
  throw new Error(
    `Static shell ${staticBytes} bytes exceeds ${staticAssetLimit} byte guardrail`,
  );
}
if (staticAssetLimit - staticBytes < staticAssetReserve) {
  throw new Error(
    `Static asset reserve ${staticAssetLimit - staticBytes} is below the ${staticAssetReserve} byte operating threshold`,
  );
}

if (
  (await hashStaticArtifact({ outputRoot: staticRoot, manifest })) !==
  provenance.artifactSha256
) {
  throw new Error("Static artifact hash does not match its build provenance");
}

const inspectableExtensions = new Set([
  "",
  ".css",
  ".html",
  ".js",
  ".json",
  ".map",
  ".mjs",
  ".cjs",
  ".svg",
  ".txt",
  ".webmanifest",
  ".xml",
]);
for (const file of staticFiles) {
  if (!inspectableExtensions.has(path.extname(file))) continue;
  const source = await readFile(file, "utf8");
  assertStaticOutputProviderIndependent(
    source,
    `Static output ${path.relative(staticRoot, file)}`,
  );
}

console.log(
  JSON.stringify({
    gateway: {
      rawBytes: gateway.byteLength,
      gzipBytes: gatewayGzipBytes,
      gzipLimitBytes: gatewayGzipLimit,
    },
    staticAssets: {
      files: staticFiles.length,
      bytes: staticBytes,
      limitBytes: staticAssetLimit,
      routes: manifest.routes.length,
      clientShells: Object.keys(manifest.clientShells ?? {}).length,
    },
    provenance: {
      sourceCommit: provenance.sourceCommit,
      sourceTreeState: provenance.sourceTreeState,
      productBaselineCommit: provenance.productBaselineCommit,
      productParityStatus: provenance.productParityStatus,
      artifactSha256: provenance.artifactSha256,
    },
  }),
);
