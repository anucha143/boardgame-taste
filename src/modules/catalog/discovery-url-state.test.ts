import { describe, expect, it } from "vitest";

import {
  DEFAULT_CATALOG_DISCOVERY_URL_STATE,
  parseCatalogDiscoveryUrlState,
  toCatalogDiscoveryRequestSearchParams,
  toCatalogDiscoveryUrlSearchParams,
} from "./discovery-url-state";

describe("catalog discovery URL state", () => {
  it("uses rank without a query and relevance with a query", () => {
    expect(parseCatalogDiscoveryUrlState(new URLSearchParams()).sort).toBe(
      "rank",
    );
    expect(
      parseCatalogDiscoveryUrlState(new URLSearchParams("sort=relevance")).sort,
    ).toBe("rank");
    expect(
      parseCatalogDiscoveryUrlState(new URLSearchParams("q=azul")).sort,
    ).toBe("relevance");
    const ranked = parseCatalogDiscoveryUrlState(
      new URLSearchParams("sort=rating-ranked"),
    );
    expect(toCatalogDiscoveryRequestSearchParams(ranked).get("sort")).toBe(
      "rating-ranked",
    );
  });
  it("uses backward-compatible defaults for missing or invalid values", () => {
    const params = new URLSearchParams({
      sort: "popular",
      players: "0",
      maxMinutes: "forever",
      complexity: "impossible",
      type: "video-game",
      layout: "poster",
      page: "21",
      category: " ",
    });

    expect(parseCatalogDiscoveryUrlState(params)).toEqual(
      DEFAULT_CATALOG_DISCOVERY_URL_STATE,
    );
  });

  it("round trips bounded filters and the selected layout", () => {
    const state = parseCatalogDiscoveryUrlState(
      new URLSearchParams({
        q: " Azul ",
        sort: "rating",
        players: "4",
        maxMinutes: "60",
        complexity: "easy",
        type: "boardgame",
        category: "Abstract Strategy",
        mechanic: "Tile Placement",
        layout: "table",
        page: "3",
      }),
    );

    expect(
      parseCatalogDiscoveryUrlState(toCatalogDiscoveryUrlSearchParams(state)),
    ).toEqual(state);
  });

  it("keeps layout out of API requests so switching views does not refetch", () => {
    const state = {
      ...DEFAULT_CATALOG_DISCOVERY_URL_STATE,
      q: "Azul",
      layout: "cards" as const,
      category: "Abstract Strategy",
    };

    const params = toCatalogDiscoveryRequestSearchParams(
      state,
      "signed-cursor",
    );

    expect(params.get("q")).toBe("Azul");
    expect(params.get("limit")).toBe("24");
    expect(params.get("cursor")).toBe("signed-cursor");
    expect(params.get("category")).toBe("Abstract Strategy");
    expect(params.has("layout")).toBe(false);
    expect(params.has("page")).toBe(false);
  });

  it("does not send one-character title drafts to discovery", () => {
    const params = toCatalogDiscoveryRequestSearchParams({
      ...DEFAULT_CATALOG_DISCOVERY_URL_STATE,
      q: "A",
    });

    expect(params.has("q")).toBe(false);
  });
});
