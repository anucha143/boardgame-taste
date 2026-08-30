const approvedPublicEnvironmentNames = new Set([
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPPORT_EMAIL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED",
]);

const sensitiveEnvironmentNamePattern =
  /(?:SECRET|TOKEN|PASSWORD|PASSPHRASE|PRIVATE|CREDENTIAL|SERVICE_ROLE|API_KEY)/i;

export function isServerOnlyEnvironmentName(name) {
  if (approvedPublicEnvironmentNames.has(name)) return false;
  return (
    sensitiveEnvironmentNamePattern.test(name) || /^VERCEL(?:_|$)/i.test(name)
  );
}

export function createCloudflareStaticBuildEnv(environment, siteUrl) {
  const buildEnvironment = { ...environment };
  for (const name of Object.keys(buildEnvironment)) {
    if (isServerOnlyEnvironmentName(name)) {
      // Keep the key defined so Next's dotenv loader cannot restore its value.
      buildEnvironment[name] = "";
    }
  }
  return {
    ...buildEnvironment,
    APP_DATA_MODE: "fixture",
    BGG_ADAPTER_MODE: "fixture",
    NEXT_PUBLIC_SITE_URL: siteUrl,
    STATIC_SHELL_BUILD: "1",
  };
}

export function configuredServerSecretValues(environment) {
  return [
    ...new Set(
      Object.entries(environment)
        .filter(([name, value]) => {
          return (
            isServerOnlyEnvironmentName(name) &&
            typeof value === "string" &&
            value.length >= 12
          );
        })
        .map(([, value]) => value),
    ),
  ];
}

export function assertNoConfiguredServerSecretValues(
  source,
  environment,
  label,
) {
  const bytes = Buffer.isBuffer(source) ? source : Buffer.from(source);
  for (const value of configuredServerSecretValues(environment)) {
    if (bytes.includes(Buffer.from(value))) {
      throw new Error(`${label} contains a configured server-only value`);
    }
  }
}
