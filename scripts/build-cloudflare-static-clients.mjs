import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { build } from "esbuild";

import { validateCloudflareStaticPublicEnv } from "./validate-cloudflare-static-public-env.mjs";

export async function buildCloudflareStaticClients({ projectRoot }) {
  const publicEnv = validateCloudflareStaticPublicEnv();
  const outputRoot = path.join(projectRoot, ".cloudflare-static-clients");
  await rm(outputRoot, { recursive: true, force: true });
  await mkdir(outputRoot, { recursive: true });

  const result = await build({
    absWorkingDir: projectRoot,
    entryPoints: {
      auth: "src/static-shell/auth-entry.tsx",
      authCallback: "src/static-shell/auth-callback-entry.tsx",
      authMfa: "src/static-shell/auth-mfa-entry.tsx",
      discover: "src/static-shell/discover-entry.tsx",
      member: "src/static-shell/member-entry.tsx",
    },
    outdir: outputRoot,
    entryNames: "[name]-[hash]",
    bundle: true,
    minify: true,
    metafile: true,
    platform: "browser",
    format: "iife",
    target: ["es2022"],
    charset: "utf8",
    jsx: "automatic",
    legalComments: "none",
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify(
        publicEnv.supabaseUrl,
      ),
      "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
        publicEnv.publishableKey,
      ),
      "process.env.NEXT_PUBLIC_SITE_URL": JSON.stringify(publicEnv.siteUrl),
      "process.env.NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED": JSON.stringify(
        publicEnv.phase3PresentationEnabled ? "1" : "0",
      ),
    },
    alias: {
      "next/image": path.join(projectRoot, "src/static-shell/next-image.tsx"),
      "next/link": path.join(projectRoot, "src/static-shell/next-link.tsx"),
      "next/navigation": path.join(
        projectRoot,
        "src/static-shell/next-navigation.ts",
      ),
    },
  });

  const outputFor = (entryPoint) =>
    Object.entries(result.metafile.outputs).find(([, output]) =>
      output.entryPoint?.endsWith(entryPoint),
    )?.[0];
  const authOutput = outputFor("src/static-shell/auth-entry.tsx");
  const authCallbackOutput = outputFor(
    "src/static-shell/auth-callback-entry.tsx",
  );
  const authMfaOutput = outputFor("src/static-shell/auth-mfa-entry.tsx");
  const discoverOutput = outputFor("src/static-shell/discover-entry.tsx");
  const memberOutput = outputFor("src/static-shell/member-entry.tsx");
  if (
    !authOutput ||
    !authCallbackOutput ||
    !authMfaOutput ||
    !discoverOutput ||
    !memberOutput
  ) {
    throw new Error("A required static client output was not generated.");
  }
  for (const output of [
    authOutput,
    authCallbackOutput,
    authMfaOutput,
    discoverOutput,
    memberOutput,
  ]) {
    const source = await readFile(path.join(projectRoot, output), "utf8");
    if (!source.includes(publicEnv.supabaseOrigin)) {
      throw new Error(
        `Static client ${path.basename(output)} is missing the validated Supabase origin.`,
      );
    }
  }

  const manifest = {
    version: 1,
    entries: {
      auth: path.basename(authOutput),
      authCallback: path.basename(authCallbackOutput),
      authMfa: path.basename(authMfaOutput),
      discover: path.basename(discoverOutput),
      member: path.basename(memberOutput),
      // Public pages and Discover share the same session-aware header runtime.
      publicHeader: path.basename(discoverOutput),
    },
  };
  await writeFile(
    path.join(outputRoot, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
  return { outputRoot, manifest };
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
  const result = await buildCloudflareStaticClients({ projectRoot });
  console.log(`Static clients built at ${result.outputRoot}`);
}
