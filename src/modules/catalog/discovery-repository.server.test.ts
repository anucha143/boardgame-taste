// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { CatalogDiscoveryCursorError } from "./discovery-cursor.server";
import {
  CatalogDiscoveryUnavailableError,
  DemoCatalogDiscoveryRepository,
  SupabaseCatalogDiscoveryRepository,
} from "./discovery-repository.server";

describe("DemoCatalogDiscoveryRepository", () => {
  it("keeps result counts stable while paginating", async () => {
    const repository = new DemoCatalogDiscoveryRepository(
      () => new Date("2026-08-04T00:00:00.000Z"),
    );
    const firstResult = await repository.discover({
      q: "",
      sort: "rank",
      limit: 2,
    });
    const first = firstResult.payload;
    const secondResult = await repository.discover({
      q: "",
      sort: "rank",
      limit: 2,
      cursor: first.pageInfo.nextCursor ?? undefined,
    });
    const second = secondResult.payload;

    expect(firstResult.pageType).toBe("first-page");
    expect(secondResult.pageType).toBe("cursor-page");
    expect(firstResult.snapshotId).toBe("00000000-0000-4000-8000-000000000002");
    expect(first.resultCount).toBe(6);
    expect(first.items).toHaveLength(2);
    expect(first.pageInfo.hasNextPage).toBe(true);
    expect(second.resultCount).toBe(6);
    expect(second.items).toHaveLength(2);
    expect(second.items.map((item) => item.bggId)).not.toEqual(
      expect.arrayContaining(first.items.map((item) => item.bggId)),
    );
  });

  it("supports title and hydrated metadata filters", async () => {
    const repository = new DemoCatalogDiscoveryRepository();

    const title = (
      await repository.discover({
        q: "azul",
        sort: "relevance",
        limit: 12,
      })
    ).payload;
    const players = (
      await repository.discover({
        q: "",
        sort: "rank",
        limit: 12,
        players: 6,
      })
    ).payload;
    const category = (
      await repository.discover({
        q: "",
        sort: "name",
        limit: 12,
        category: "  ANIMALS ",
      })
    ).payload;

    expect(title.items.map((item) => item.primaryName)).toEqual(["Azul"]);
    expect(players.items.map((item) => item.primaryName)).toEqual([
      "Heat: Pedal to the Metal",
    ]);
    expect(category.items.map((item) => item.primaryName)).toEqual([
      "Cascadia",
      "Wingspan",
    ]);
  });

  it("rejects a cursor reused with a different query", async () => {
    const repository = new DemoCatalogDiscoveryRepository();
    const first = (
      await repository.discover({
        q: "",
        sort: "rank",
        limit: 2,
      })
    ).payload;

    await expect(
      repository.discover({
        q: "azul",
        sort: "rank",
        limit: 2,
        cursor: first.pageInfo.nextCursor ?? undefined,
      }),
    ).rejects.toBeInstanceOf(CatalogDiscoveryCursorError);
  });

  it("does not fall back to an inactive snapshot", async () => {
    const query = {
      select: vi.fn(),
      eq: vi.fn(),
      in: vi.fn(),
      order: vi.fn(),
      limit: vi.fn(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.in.mockReturnValue(query);
    query.order.mockReturnValue(query);
    query.limit.mockReturnValue(query);

    const admin = {
      from: vi.fn().mockReturnValue(query),
      rpc: vi.fn(),
    };
    const repository = new SupabaseCatalogDiscoveryRepository(admin as never);

    await expect(
      repository.discover({ q: "", sort: "rank", limit: 1 }),
    ).rejects.toBeInstanceOf(CatalogDiscoveryUnavailableError);
    expect(query.eq).toHaveBeenCalledWith("status", "active");
    expect(admin.rpc).not.toHaveBeenCalled();
  });

  it("continues an authenticated cursor on a retired immutable snapshot", async () => {
    const demo = new DemoCatalogDiscoveryRepository(
      () => new Date("2026-08-04T00:00:00.000Z"),
    );
    const first = await demo.discover({ q: "", sort: "rank", limit: 2 });
    const cursor = first.payload.pageInfo.nextCursor;
    expect(cursor).toBeTruthy();

    const query = {
      select: vi.fn(),
      eq: vi.fn(),
      in: vi.fn(),
      order: vi.fn(),
      limit: vi.fn(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          id: "00000000-0000-4000-8000-000000000002",
          status: "retired",
          activated_at: "2026-08-04T00:00:00.000Z",
          source_fetched_at: "2026-08-04T00:00:00.000Z",
        },
        error: null,
      }),
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.in.mockReturnValue(query);
    query.order.mockReturnValue(query);
    query.limit.mockReturnValue(query);

    const admin = {
      from: vi.fn().mockReturnValue(query),
      rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
    };
    const repository = new SupabaseCatalogDiscoveryRepository(admin as never);

    const result = await repository.discover({
      q: "",
      sort: "rank",
      limit: 2,
      cursor: cursor ?? undefined,
    });

    expect(result.pageType).toBe("cursor-page");
    expect(query.in).toHaveBeenCalledWith("status", ["active", "retired"]);
    expect(admin.rpc).toHaveBeenCalledWith(
      "discover_bgg_catalog",
      expect.objectContaining({ p_include_metadata: false }),
    );
  });
});
