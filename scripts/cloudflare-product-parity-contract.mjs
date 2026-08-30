export const PRODUCT_BASELINE_COMMIT =
  "f1a08285535dd3f71c4aeb0de6307d3da47da6c4";

export const CLOUDFLARE_ARCHITECTURE_BASELINE_COMMIT =
  "98bb0c3a3c96913985f8c0e3e80373a75b75f12e";

export const PRODUCT_PARITY_STATUS = "restoration-in-progress";

export const REQUIRED_STATIC_ROUTES = Object.freeze([
  "/",
  "/en",
  "/en/auth/callback",
  "/en/auth/mfa",
  "/en/auth/sign-in",
  "/en/auth/sign-up",
  "/en/community-guidelines",
  "/en/data-sources",
  "/en/discover",
  "/en/home",
  "/en/library",
  "/en/moderation",
  "/en/onboarding",
  "/en/plays",
  "/en/plays/new",
  "/en/privacy",
  "/en/profile",
  "/en/recommendations",
  "/en/report",
  "/en/settings",
  "/en/terms",
]);

export function assertStaticRouteContract(routes) {
  if (!Array.isArray(routes)) {
    throw new Error("Static route contract must be an array.");
  }
  const actual = [...new Set(routes)].sort();
  const expected = [...REQUIRED_STATIC_ROUTES].sort();
  if (
    actual.length !== routes.length ||
    actual.length !== expected.length ||
    actual.some((route, index) => route !== expected[index])
  ) {
    throw new Error(
      `Static route contract changed: expected ${expected.join(", ")}; received ${actual.join(", ")}`,
    );
  }
}

export function assertStaticOutputProviderIndependent(source, label) {
  const vercelHostname =
    /(^|[^a-z0-9.-])(?:[a-z0-9-]+\.)*vercel\.(?:app|com)(?=$|[^a-z0-9.-])/i;
  if (
    source.includes("/_next/image") ||
    vercelHostname.test(source) ||
    source.includes("VERCEL_AUTOMATION_BYPASS_SECRET") ||
    /\bx-vercel-/i.test(source)
  ) {
    throw new Error(`${label} contains a Vercel or Next image dependency`);
  }
}
