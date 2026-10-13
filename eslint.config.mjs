import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores([
    ".next/**",
    "out/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "output/**",
    ".artifacts/**",
    "boardgametaste/**",
    ".open-next/**",
    ".cloudflare-static-clients/**",
    ".cloudflare-static-shell/**",
    ".catalog-hydration/**",
    ".wrangler/**",
    ".wrangler-dry-run/**",
    ".wrangler-free-gateway/**",
    "supabase/.temp/**",
    "worker-configuration.d.ts",
    "worker-configuration.free-gateway.d.ts",
  ]),
]);
