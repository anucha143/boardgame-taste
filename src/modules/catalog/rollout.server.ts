import { env } from "@/lib/env";

import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/rollout.server");

export const CATALOG_FEATURE_NAMES = [
  "catalog_dump_import",
  "catalog_v2_search",
  "catalog_layout_switcher",
  "catalog_demand_hydration",
] as const;

export type CatalogFeatureName = (typeof CATALOG_FEATURE_NAMES)[number];
export type CatalogFeatureSetting = "off" | "on";

const DEFAULT_SETTINGS: Record<CatalogFeatureName, CatalogFeatureSetting> = {
  catalog_dump_import: "off",
  catalog_v2_search: "on",
  catalog_layout_switcher: "on",
  catalog_demand_hydration: "on",
};

const CONFIGURED_SETTINGS: Partial<
  Record<CatalogFeatureName, CatalogFeatureSetting>
> = {
  catalog_dump_import: env.CATALOG_DUMP_IMPORT,
  catalog_v2_search: env.CATALOG_V2_SEARCH,
  catalog_layout_switcher: env.CATALOG_LAYOUT_SWITCHER,
  catalog_demand_hydration: env.CATALOG_DEMAND_HYDRATION,
};

export function getCatalogFeatureSetting(
  feature: CatalogFeatureName,
): CatalogFeatureSetting {
  return resolveCatalogFeatureSetting(feature, CONFIGURED_SETTINGS[feature]);
}

export function resolveCatalogFeatureSetting(
  feature: CatalogFeatureName,
  configured: CatalogFeatureSetting | undefined,
): CatalogFeatureSetting {
  return configured ?? DEFAULT_SETTINGS[feature];
}

export function isCatalogFeatureEnabled(feature: CatalogFeatureName) {
  return getCatalogFeatureSetting(feature) === "on";
}

export function getCatalogFeatureFlags() {
  return Object.fromEntries(
    CATALOG_FEATURE_NAMES.map((feature) => [
      feature,
      isCatalogFeatureEnabled(feature),
    ]),
  ) as Record<CatalogFeatureName, boolean>;
}
