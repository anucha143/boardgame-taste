import { z } from "zod";

const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());
const optionalString = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).optional(),
);

const EnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
    APP_DATA_MODE: z.enum(["fixture", "supabase"]).default("fixture"),
    NEXT_PUBLIC_SITE_URL: optionalUrl.default("http://localhost:3000"),
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: optionalString,
    NEXT_PUBLIC_SUPPORT_EMAIL: z.preprocess(
      emptyToUndefined,
      z.email().optional(),
    ),
    NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalString,
    SUPABASE_SERVICE_ROLE_KEY: optionalString,
    RATE_LIMIT_SECRET: optionalString,
    CATALOG_DISCOVERY_CURSOR_SECRET: optionalString,
    CATALOG_DUMP_IMPORT: z.enum(["off", "on"]).optional(),
    CATALOG_V2_SEARCH: z.enum(["off", "on"]).optional(),
    CATALOG_LAYOUT_SWITCHER: z.enum(["off", "on"]).optional(),
    CATALOG_DEMAND_HYDRATION: z.enum(["off", "on"]).optional(),
    BGG_APPLICATION_TOKEN: optionalString,
    BGG_ADAPTER_MODE: z.enum(["fixture", "live"]).default("fixture"),
    CRON_SECRET: optionalString,
    HEALTHCHECK_SECRET: optionalString,
    LOG_LEVEL: z
      .enum(["silent", "error", "warn", "info", "debug"])
      .default("info"),
  })
  .superRefine((value, context) => {
    const hasUrl = Boolean(value.NEXT_PUBLIC_SUPABASE_URL);
    const hasKey = Boolean(value.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    if (hasUrl !== hasKey) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_SUPABASE_URL"],
        message:
          "Supabase URL and publishable key must be configured together.",
      });
    }

    if (
      value.APP_DATA_MODE === "supabase" &&
      (!hasUrl || !hasKey || !value.SUPABASE_SERVICE_ROLE_KEY)
    ) {
      context.addIssue({
        code: "custom",
        path: ["APP_DATA_MODE"],
        message:
          "Supabase data mode requires the URL, publishable key, and service-role key.",
      });
    }

    if (
      value.APP_DATA_MODE === "supabase" &&
      !value.CATALOG_DISCOVERY_CURSOR_SECRET
    ) {
      context.addIssue({
        code: "custom",
        path: ["CATALOG_DISCOVERY_CURSOR_SECRET"],
        message:
          "Supabase data mode requires a server-only catalog discovery cursor secret.",
      });
    }

    if (
      value.CATALOG_DISCOVERY_CURSOR_SECRET &&
      new TextEncoder().encode(value.CATALOG_DISCOVERY_CURSOR_SECRET).length <
        32
    ) {
      context.addIssue({
        code: "custom",
        path: ["CATALOG_DISCOVERY_CURSOR_SECRET"],
        message:
          "Catalog discovery cursor secret must contain at least 32 bytes.",
      });
    }

    if (
      value.VERCEL_ENV === "production" &&
      value.APP_DATA_MODE !== "supabase"
    ) {
      context.addIssue({
        code: "custom",
        path: ["APP_DATA_MODE"],
        message: "Production deployments must use Supabase data mode.",
      });
    }

    if (value.VERCEL_ENV === "production") {
      for (const key of [
        "CRON_SECRET",
        "HEALTHCHECK_SECRET",
        "RATE_LIMIT_SECRET",
        "NEXT_PUBLIC_SUPPORT_EMAIL",
      ] as const) {
        if (!value[key]) {
          context.addIssue({
            code: "custom",
            path: [key],
            message: `${key} is required for production readiness.`,
          });
        }
      }
      for (const key of [
        "CATALOG_DUMP_IMPORT",
        "CATALOG_V2_SEARCH",
        "CATALOG_LAYOUT_SWITCHER",
        "CATALOG_DEMAND_HYDRATION",
      ] as const) {
        if (!value[key]) {
          context.addIssue({
            code: "custom",
            path: [key],
            message: `${key} must be explicitly set to off or on in production.`,
          });
        }
      }
      if (value.BGG_ADAPTER_MODE !== "live") {
        context.addIssue({
          code: "custom",
          path: ["BGG_ADAPTER_MODE"],
          message: "Production requires the approved live BGG adapter.",
        });
      }
    }

    if (value.BGG_ADAPTER_MODE === "live" && !value.BGG_APPLICATION_TOKEN) {
      context.addIssue({
        code: "custom",
        path: ["BGG_APPLICATION_TOKEN"],
        message: "A BGG application token is required in live mode.",
      });
    }
  });

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    `Invalid environment configuration: ${z.prettifyError(parsed.error)}`,
  );
}

export const env = parsed.data;
export const isSupabaseConfigured = Boolean(
  env.APP_DATA_MODE === "supabase" &&
  env.NEXT_PUBLIC_SUPABASE_URL &&
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
