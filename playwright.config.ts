import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3000);
const baseURL = `http://127.0.0.1:${port}`;
const runSupabaseE2e = process.env.RUN_SUPABASE_E2E === "1";

export default defineConfig({
  testDir: "./tests/e2e",
  testIgnore: "cloudflare-packaged.spec.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: [["html", { open: "never" }], ["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
        viewport: { width: 320, height: 720 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],
  webServer: {
    command: `npm run build && npm run start -- --port ${port}`,
    url: `${baseURL}/en`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      // Keep the default suite deterministic even when a developer's
      // `.env.local` points at production-like services. The explicitly
      // enabled Supabase suite retains its caller-provided integration mode.
      APP_DATA_MODE: runSupabaseE2e
        ? (process.env.APP_DATA_MODE ?? "supabase")
        : "fixture",
      BGG_ADAPTER_MODE: runSupabaseE2e
        ? (process.env.BGG_ADAPTER_MODE ?? "fixture")
        : "fixture",
      NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED: "1",
      PLAYWRIGHT_TEST: "1",
    },
  },
});
