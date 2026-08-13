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

  it("uses full-catalog relevance order without dropping games that lack covers", async () => {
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
            items: [game(148228, "Splendor"), game(364073, "Splendor Duel")],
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
          url.startsWith("/api/catalog/discover?q=spl&sort=relevance&limit=48"),
        ),
      ).toBe(true),
    );
    await waitFor(() =>
      expect(screen.getAllByText("Splendor").length).toBeGreaterThan(0),
    );

    const gameButtons = screen
      .getAllByRole("button")
      .filter((button) => button.hasAttribute("aria-pressed"));
    expect(gameButtons[0]).toHaveTextContent("Splendor");
    expect(gameButtons[1]).toHaveTextContent("Splendor Duel");
  });
});
