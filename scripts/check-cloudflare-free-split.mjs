import { gzipSync } from "node:zlib";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const staticRoot = path.join(projectRoot, ".cloudflare-static-shell");
const gatewayPath = path.join(
  projectRoot,
  ".wrangler-free-gateway",
  "cloudflare-free-gateway.js",
);
const manifestPath = path.join(staticRoot, "static-shell-manifest.json");
const gatewayGzipLimit = 32 * 1024;
const staticAssetLimit = 5 * 1024 * 1024;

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
if (
  gatewaySource.includes("DYNAMIC_ORIGIN") ||
  gatewaySource.includes("VERCEL_AUTOMATION_BYPASS_SECRET") ||
  gatewaySource.includes("x-vercel-protection-bypass")
) {
  throw new Error("Free gateway still contains a Vercel compatibility backend");
}

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
if (
  manifest.runtime !== "static-assets" ||
  manifest.nextClientRuntime !== false
) {
  throw new Error(
    "Static shell manifest does not disable the Next client runtime",
  );
}
if (!Array.isArray(manifest.routes) || manifest.routes.length < 5) {
  throw new Error("Static shell route allowlist unexpectedly shrank");
}
const discoverClient = manifest.clientShells?.["/en/discover"];
if (
  typeof discoverClient !== "string" ||
  !discoverClient.startsWith("/_static-shell/client/") ||
  !discoverClient.endsWith(".js")
) {
  throw new Error("Discover static client bundle is missing from the manifest");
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
  }),
);
