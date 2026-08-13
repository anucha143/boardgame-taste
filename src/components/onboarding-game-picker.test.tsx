import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { INITIAL_PROFILE } from "@/modules/demo/data";
import type { CatalogGamePreview } from "@/modules/catalog/dto";

import { OnboardingGamePicker } from "./onboarding-game-picker";

function game(bggId: number, primaryName: string): CatalogGamePreview {
  return {
    bggId,
    type: "boardgame",
    primaryName,
    yearPublished: 2014,
    thumbnailUrl: null,
    imageUrl: null,
    bggUrl: `https://boardgamegeek.com/boardgame/${bggId}`,
    minPlayers: 2,
    maxPlayers: 4,
    minPlaytimeMinutes: 30,
    maxPlaytimeMinutes: 60,
    bggRating: 7,
    complexityWeight: 2,
    categories: [],
    mechanics: [],
  };
}

describe("OnboardingGamePicker", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("preserves relevance order while hiding search results without covers", async () => {
    const requests: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      requests.push(url);
      if (url === "/api/catalog/browse") {
        return new Response(
          JSON.stringify({ data: { games: [], expanding: false } }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.startsWith("/api/catalog/discover?")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                ...game(148228, "Splendor"),
                gameRank: 1,
                averageRating: 7,
                detailAvailable: false,
              },
              {
                ...game(364073, "Splendor Duel"),
                thumbnailUrl: "https://cf.geekdo-images.com/duel.jpg",
                gameRank: 2,
                averageRating: 7,
                detailAvailable: true,
              },
            ],
            pageInfo: { nextCursor: null, hasNextPage: false },
            resultCount: 2,
            catalogSnapshotAt: "2026-08-14T00:00:00.000Z",
            detailFreshness: { newestAt: null, coverage: "none" },
            coverage: "full-title-index",
            detailHydration: { status: "idle", candidateIds: [] },
            requestId: "00000000-0000-4000-8000-000000000001",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(
      <OnboardingGamePicker
        locale="en"
        profile={INITIAL_PROFILE}
        selectedGames={[]}
        onToggle={vi.fn()}
        minimum={3}
        maximum={5}
      />,
    );

    await user.type(
      screen.getByRole("searchbox", {
        name: "Search BoardGameGeek by game title",
      }),
      "spl",
    );

    await waitFor(() =>
      expect(
        requests.some((url) =>
          url.startsWith("/api/catalog/discover?q=spl&sort=relevance&limit=18"),
        ),
      ).toBe(true),
    );
    await waitFor(() =>
      expect(screen.getByText("Splendor Duel")).toBeVisible(),
    );

    const gameButtons = screen
      .getAllByRole("button")
      .filter((button) => button.hasAttribute("aria-pressed"));
    expect(gameButtons).toHaveLength(1);
    expect(gameButtons[0]).toHaveTextContent("Splendor Duel");
    expect(screen.queryByText("Splendor")).not.toBeInTheDocument();
  });

  it("requests the next search page with the returned cursor", async () => {
    const requests: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      requests.push(url);
      if (url === "/api/catalog/browse") {
        return new Response(
          JSON.stringify({ data: { games: [], expanding: false } }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("cursor=next-page")) {
        return discoveryResponse(
          [discoveryGame(364073, "Splendor Duel")],
          null,
        );
      }
      if (url.startsWith("/api/catalog/discover?")) {
        return discoveryResponse(
          [discoveryGame(148228, "Splendor")],
          "next-page",
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(
      <OnboardingGamePicker
        locale="en"
        profile={INITIAL_PROFILE}
        selectedGames={[]}
        onToggle={vi.fn()}
      />,
    );

    await user.type(
      screen.getByRole("searchbox", {
        name: "Search BoardGameGeek by game title",
      }),
      "spl",
    );
    await user.click(await screen.findByRole("button", { name: "Load more" }));

    await waitFor(() =>
      expect(requests.some((url) => url.includes("cursor=next-page"))).toBe(
        true,
      ),
    );
    expect(screen.getAllByText("Splendor").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Splendor Duel").length).toBeGreaterThan(0);
  });

  it("skips cursor pages that contain no usable covers", async () => {
    const requests: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      requests.push(url);
      if (url === "/api/catalog/browse") {
        return new Response(
          JSON.stringify({ data: { games: [], expanding: false } }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("cursor=empty-page")) {
        return discoveryResponse(
          [
            {
              ...discoveryGame(110604, "Splade"),
              thumbnailUrl: null,
              imageUrl: null,
            },
          ],
          "covered-page",
        );
      }
      if (url.includes("cursor=covered-page")) {
        return discoveryResponse(
          [discoveryGame(364073, "Splendor Duel")],
          null,
        );
      }
      if (url.startsWith("/api/catalog/discover?")) {
        return discoveryResponse(
          [discoveryGame(148228, "Splendor")],
          "empty-page",
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(
      <OnboardingGamePicker
        locale="en"
        profile={INITIAL_PROFILE}
        selectedGames={[]}
        onToggle={vi.fn()}
      />,
    );

    await user.type(
      screen.getByRole("searchbox", {
        name: "Search BoardGameGeek by game title",
      }),
      "spl",
    );
    await user.click(await screen.findByRole("button", { name: "Load more" }));

    await waitFor(() =>
      expect(requests.some((url) => url.includes("cursor=covered-page"))).toBe(
        true,
      ),
    );
    expect(screen.getByText("Splendor Duel")).toBeVisible();
    expect(screen.queryByText("Splade")).not.toBeInTheDocument();
  });
});

function discoveryGame(
  bggId: number,
  primaryName: string,
): ReturnType<typeof game> & {
  gameRank: number;
  averageRating: number;
  detailAvailable: boolean;
} {
  return {
    ...game(bggId, primaryName),
    thumbnailUrl: `https://cf.geekdo-images.com/${bggId}.jpg`,
    gameRank: bggId,
    averageRating: 7,
    detailAvailable: true,
  };
}

function discoveryResponse(
  items: ReturnType<typeof discoveryGame>[],
  nextCursor: string | null,
) {
  return new Response(
    JSON.stringify({
      items,
      pageInfo: { nextCursor, hasNextPage: Boolean(nextCursor) },
      resultCount: items.length,
      catalogSnapshotAt: "2026-08-14T00:00:00.000Z",
      detailFreshness: {
        newestAt: "2026-08-14T00:00:00.000Z",
        coverage: "full",
      },
      coverage: "full-title-index",
      detailHydration: { status: "idle", candidateIds: [] },
      requestId: "00000000-0000-4000-8000-000000000001",
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}
