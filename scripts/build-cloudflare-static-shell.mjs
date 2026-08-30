import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

import nextEnv from "@next/env";

import { buildCloudflareStaticClients } from "./build-cloudflare-static-clients.mjs";
import { createCloudflareStaticBuildEnv } from "./cloudflare-static-build-env.mjs";
import { packageCloudflareStaticShell } from "./package-cloudflare-static-shell.mjs";
import { validateCloudflareStaticPublicEnv } from "./validate-cloudflare-static-public-env.mjs";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
nextEnv.loadEnvConfig(projectRoot, false);
const nextBin = path.join(
  projectRoot,
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);
const siteUrl =
  process.env.FREE_STATIC_SITE_URL ??
  "https://boardgametaste-free.anucha143.workers.dev";
process.env.NEXT_PUBLIC_SITE_URL = siteUrl;
validateCloudflareStaticPublicEnv();

await new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [nextBin, "build", "--webpack"], {
    cwd: projectRoot,
    env: createCloudflareStaticBuildEnv(process.env, siteUrl),
    stdio: "inherit",
  });
  child.once("error", reject);
  child.once("exit", (code) => {
    if (code === 0) resolve();
    else reject(new Error(`Next static-shell build exited with code ${code}`));
  });
});

await buildCloudflareStaticClients({ projectRoot });
const result = await packageCloudflareStaticShell({ projectRoot });
console.log(
  `Static shell: ${result.routes.length} routes, ${result.inlineScriptHashes.length} CSP script hashes, commit ${result.provenance.sourceCommitShort}, artifact ${result.provenance.artifactSha256.slice(0, 12)}`,
);
