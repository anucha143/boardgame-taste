import { afterEach, describe, expect, it, vi } from "vitest";

const managedKeys = [
  "NODE_ENV",
  "VERCEL_ENV",
  "DEPLOYMENT_ENV",
  "APP_DATA_MODE",
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPPORT_EMAIL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "RATE_LIMIT_SECRET",
  "CATALOG_DISCOVERY_CURSOR_SECRET",
  "BGG_APPLICATION_TOKEN",
  "BGG_ADAPTER_MODE",
  "CRON_SECRET",
  "HEALTHCHECK_SECRET",
  "LOG_LEVEL",
] as const;
const mutableEnvironment = process.env as Record<string, string | undefined>;

const originalValues = Object.fromEntries(
  managedKeys.map((key) => [key, mutableEnvironment[key]]),
);

function replaceManagedEnv(values: Record<string, string>) {
  managedKeys.forEach((key) => delete mutableEnvironment[key]);
  Object.assign(mutableEnvironment, values);
}

function hostedEnv(overrides: Record<string, string> = {}) {
  return {
    NODE_ENV: "production",
    DEPLOYMENT_ENV: "staging",
    APP_DATA_MODE: "supabase",
    NEXT_PUBLIC_SITE_URL: "https://boardgametaste-staging.workers.dev",
    NEXT_PUBLIC_SUPPORT_EMAIL: "support@boardgametaste.example",
    NEXT_PUBLIC_SUPABASE_URL: "https://project-ref.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publishable-test-key",
    SUPABASE_SERVICE_ROLE_KEY: "service-role-test-key",
    RATE_LIMIT_SECRET: "rate-limit-test-secret",
    CATALOG_DISCOVERY_CURSOR_SECRET:
      "catalog-cursor-test-secret-at-least-32-bytes",
    BGG_APPLICATION_TOKEN: "bgg-test-token",
    BGG_ADAPTER_MODE: "live",
    CRON_SECRET: "cron-test-secret",
    HEALTHCHECK_SECRET: "healthcheck-test-secret",
    LOG_LEVEL: "silent",
    ...overrides,
  };
}

async function loadEnvironment() {
  vi.resetModules();
  return import("./env");
}

describe("deployment environment validation", () => {
  afterEach(() => {
    managedKeys.forEach((key) => {
      const original = originalValues[key];
      if (original === undefined) delete mutableEnvironment[key];
      else mutableEnvironment[key] = original;
    });
    vi.resetModules();
  });

  it("allows the local fixture showcase", async () => {
    replaceManagedEnv({ NODE_ENV: "test", DEPLOYMENT_ENV: "local" });

    const { env } = await loadEnvironment();

    expect(env.APP_DATA_MODE).toBe("fixture");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("rejects fixture data in a hosted staging deployment", async () => {
    replaceManagedEnv(
      hostedEnv({
        APP_DATA_MODE: "fixture",
      }),
    );

    await expect(loadEnvironment()).rejects.toThrow(
      "Hosted deployments must use Supabase data mode.",
    );
  });

  it("rejects a localhost canonical URL in hosted staging", async () => {
    replaceManagedEnv(
      hostedEnv({
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      }),
    );

    await expect(loadEnvironment()).rejects.toThrow(
      "Hosted deployments require their exact public site URL.",
    );
  });

  it("accepts a complete staging configuration", async () => {
    replaceManagedEnv(hostedEnv());

    const { env, isSupabaseConfigured } = await loadEnvironment();

    expect(env.DEPLOYMENT_ENV).toBe("staging");
    expect(isSupabaseConfigured).toBe(true);
  });
});
