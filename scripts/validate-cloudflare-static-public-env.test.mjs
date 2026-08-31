import assert from "node:assert/strict";
import test from "node:test";

import { validateCloudflareStaticPublicEnv } from "./validate-cloudflare-static-public-env.mjs";

const VALID_ENV = {
  NEXT_PUBLIC_SITE_URL: "https://boardgametaste-free.example/",
  NEXT_PUBLIC_SUPABASE_URL: "https://preview-project.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public-preview-key",
};

test("validates complete hosted static public configuration", () => {
  assert.deepEqual(validateCloudflareStaticPublicEnv(VALID_ENV), {
    phase3PresentationEnabled: false,
    publishableKey: "public-preview-key",
    siteUrl: "https://boardgametaste-free.example/",
    siteOrigin: "https://boardgametaste-free.example",
    supabaseUrl: "https://preview-project.supabase.co/",
    supabaseOrigin: "https://preview-project.supabase.co",
  });
});

test("accepts an explicitly enabled Phase 3 presentation", () => {
  assert.equal(
    validateCloudflareStaticPublicEnv({
      ...VALID_ENV,
      NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED: "1",
    }).phase3PresentationEnabled,
    true,
  );
});

for (const [name, value] of [
  ["NEXT_PUBLIC_SUPABASE_URL", ""],
  ["NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321"],
  ["NEXT_PUBLIC_SUPABASE_URL", "https://localhost:54321"],
  ["NEXT_PUBLIC_SITE_URL", "http://localhost:3000"],
  ["NEXT_PUBLIC_SITE_URL", "not-a-url"],
  ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", ""],
  ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_secret_server-only-fixture"],
  [
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    `header.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.signature`,
  ],
]) {
  test(`rejects unsafe or missing ${name}`, () => {
    assert.throws(
      () => validateCloudflareStaticPublicEnv({ ...VALID_ENV, [name]: value }),
      new RegExp(name),
    );
  });
}

test("rejects an invalid Phase 3 presentation flag", () => {
  assert.throws(
    () =>
      validateCloudflareStaticPublicEnv({
        ...VALID_ENV,
        NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED: "yes",
      }),
    /NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED/,
  );
});
