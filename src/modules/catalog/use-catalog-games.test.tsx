import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCatalogGames } from "./use-catalog-games";

function detailResponse(bggId: number, title: string) {
  return new Response(
    JSON.stringify({
      data: {
        bggId,
        type: "boardgame",
        primaryName: title,
        yearPublished: 2026,
        minPlayers: 1,
        maxPlayers: 4,
        minPlaytimeMinutes: 30,
        maxPlaytimeMinutes: 60,
        bggRating: 7.5,
        complexityWeight: 2.1,
        description: null,
        imageUrl: null,
        thumbnailUrl: null,
        bggUrl: `https://boardgamegeek.com/boardgame/${bggId}`,
        categories: [],
        mechanics: [{ bggId: 2041, name: "Open Drafting" }],
      },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

describe("useCatalogGames", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("retries a catalog detail while hydration is pending", async () => {
    vi.useFakeTimers();
    const bggId = 987654;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 202 }))
      .mockResolvedValueOnce(detailResponse(bggId, "Hydrated Game"));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useCatalogGames([bggId]));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(result.current.has(bggId)).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(result.current.get(bggId)?.title).toBe("Hydrated Game");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("respects Retry-After for a transient server failure", async () => {
    vi.useFakeTimers();
    const bggId = 987655;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { "retry-after": "60" } }),
      )
      .mockResolvedValueOnce(detailResponse(bggId, "Recovered Game"));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useCatalogGames([bggId]));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(59_000);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.get(bggId)?.title).toBe("Recovered Game");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("bounds automatic retries for a persistent transient failure", async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    renderHook(() => useCatalogGames([987656]));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    for (const delay of [500, 1_000, 2_000]) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(delay);
        await Promise.resolve();
        await Promise.resolve();
      });
    }
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
