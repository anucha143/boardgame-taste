import assert from "node:assert/strict";
import test from "node:test";

import {
  assertNoConfiguredServerSecretValues,
  createCloudflareStaticBuildEnv,
} from "./cloudflare-static-build-env.mjs";

const canary = "static-build-secret-canary-7f649d2e";

test("static build environment blanks server-only values before Next loads dotenv", () => {
  const result = createCloudflareStaticBuildEnv(
    {
      PATH: "safe-system-path",
      GITHUB_TOKEN: canary,
      SUPABASE_SERVICE_ROLE_KEY: `${canary}-service-role`,
      NEXT_PUBLIC_SUPABASE_URL: "https://preview.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
    },
    "https://preview.example",
  );

  assert.equal(result.PATH, "safe-system-path");
  assert.equal(result.GITHUB_TOKEN, "");
  assert.equal(result.SUPABASE_SERVICE_ROLE_KEY, "");
  assert.equal(
    result.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    "sb_publishable_fixture",
  );
  assert.equal(result.NEXT_PUBLIC_SITE_URL, "https://preview.example");
  assert.equal(result.APP_DATA_MODE, "fixture");
});

test("packaging canary check rejects secret values without echoing them", () => {
  const environment = { RATE_LIMIT_SECRET: canary };
  let error;
  try {
    assertNoConfiguredServerSecretValues(
      `<script>const accidental = ${JSON.stringify(canary)}</script>`,
      environment,
      "fixture.html",
    );
  } catch (caught) {
    error = caught;
  }
  assert.ok(error instanceof Error);
  assert.doesNotMatch(error.message, new RegExp(canary));
  assert.match(error.message, /configured server-only value/);
  assert.doesNotThrow(() =>
    assertNoConfiguredServerSecretValues(
      "<main>safe</main>",
      environment,
      "fixture.html",
    ),
  );
});
