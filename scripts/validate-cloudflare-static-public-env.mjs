const loopbackHostnames = new Set([
  "0.0.0.0",
  "127.0.0.1",
  "::1",
  "[::1]",
  "localhost",
]);

function requiredHttpsUrl(name, rawValue) {
  const value = rawValue?.trim();
  if (!value) throw new Error(`${name} is required for static client builds.`);

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid HTTPS URL.`);
  }
  const hostname = url.hostname.toLowerCase();
  if (
    url.protocol !== "https:" ||
    loopbackHostnames.has(hostname) ||
    hostname.endsWith(".localhost") ||
    hostname.startsWith("127.")
  ) {
    throw new Error(`${name} must use HTTPS on a non-loopback host.`);
  }
  return url;
}

function jwtRole(value) {
  const parts = value.split(".");
  if (parts.length !== 3) return undefined;
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")).role;
  } catch {
    return undefined;
  }
}

export function validateCloudflareStaticPublicEnv(environment = process.env) {
  const supabaseUrl = requiredHttpsUrl(
    "NEXT_PUBLIC_SUPABASE_URL",
    environment.NEXT_PUBLIC_SUPABASE_URL,
  );
  const siteUrl = requiredHttpsUrl(
    "NEXT_PUBLIC_SITE_URL",
    environment.NEXT_PUBLIC_SITE_URL,
  );
  const publishableKey =
    environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!publishableKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required for static client builds.",
    );
  }
  if (
    publishableKey.toLowerCase().startsWith("sb_secret_") ||
    jwtRole(publishableKey) === "service_role"
  ) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must not contain a server-only Supabase key.",
    );
  }
  const phase3Presentation =
    environment.NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED?.trim() ?? "0";
  if (phase3Presentation !== "0" && phase3Presentation !== "1") {
    throw new Error(
      "NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED must be either 0 or 1.",
    );
  }

  return {
    phase3PresentationEnabled: phase3Presentation === "1",
    publishableKey,
    siteUrl: siteUrl.toString(),
    siteOrigin: siteUrl.origin,
    supabaseUrl: supabaseUrl.toString(),
    supabaseOrigin: supabaseUrl.origin,
  };
}
