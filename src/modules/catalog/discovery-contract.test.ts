import { describe, expect, it } from "vitest";

import {
  CatalogDiscoveryRequestSchema,
  CatalogDiscoveryResultSchema,
} from "./discovery-contract";

describe("catalog discovery contract", () => {
  it("defaults to a bounded relevance page", () => {
    expect(CatalogDiscoveryRequestSchema.parse({})).toEqual({
      q: "",
      sort: "relevance",
      limit: 24,
    });
  });

  it("rejects unbounded or oversized pages", () => {
    expect(() => CatalogDiscoveryRequestSchema.parse({ limit: 49 })).toThrow();
    expect(() =>
      CatalogDiscoveryRequestSchema.parse({ cursor: "   " }),
    ).toThrow();
  });

  it("keeps snapshot and hydration freshness explicit", () => {
    const result = CatalogDiscoveryResultSchema.parse({
      items: [
        {
          bggId: 224517,
          primaryName: "Brass: Birmingham",
          yearPublished: 2018,
          gameRank: 1,
          averageRating: 8.56067,
          bggUrl: "https://boardgamegeek.com/boardgame/224517",
          detailAvailable: false,
        },
      ],
      pageInfo: { nextCursor: null, hasNextPage: false },
      resultCount: 179619,
      catalogSnapshotAt: "2026-08-04T00:00:00.000Z",
      detailFreshness: { newestAt: null, coverage: "none" },
      coverage: "full-title-index",
      requestId: "00000000-0000-4000-8000-000000000001",
    });

    expect(result.items).toHaveLength(1);
    expect(result.detailFreshness.coverage).toBe("none");
  });
});
