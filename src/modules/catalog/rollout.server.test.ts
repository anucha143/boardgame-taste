// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  CATALOG_FEATURE_NAMES,
  getCatalogFeatureFlags,
  getCatalogFeatureSetting,
  resolveCatalogFeatureSetting,
} from "./rollout.server";

describe("catalog rollout flags", () => {
  it("keeps every Plan 5 flag server-readable with safe local defaults", () => {
    expect(CATALOG_FEATURE_NAMES).toEqual([
      "catalog_dump_import",
      "catalog_v2_search",
      "catalog_layout_switcher",
      "catalog_demand_hydration",
    ]);
    expect(
      resolveCatalogFeatureSetting("catalog_dump_import", undefined),
    ).toBe("off");
    expect(resolveCatalogFeatureSetting("catalog_v2_search", undefined)).toBe(
      "on",
    );
    const flags = getCatalogFeatureFlags();
    for (const feature of CATALOG_FEATURE_NAMES) {
      expect(flags[feature]).toBe(getCatalogFeatureSetting(feature) === "on");
    }
  });
});
