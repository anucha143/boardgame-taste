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

  return {
    publishableKey,
    siteUrl: siteUrl.toString(),
    siteOrigin: siteUrl.origin,
    supabaseUrl: supabaseUrl.toString(),
    supabaseOrigin: supabaseUrl.origin,
  };
}
