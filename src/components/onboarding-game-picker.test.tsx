import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CatalogGamePreview } from "@/modules/catalog/dto";
import { INITIAL_PROFILE } from "@/modules/demo/data";

import { OnboardingGamePicker } from "./onboarding-game-picker";

const azul: CatalogGamePreview = {
  bggId: 230802,
  type: "boardgame",
  primaryName: "Azul",
  yearPublished: 2017,
  thumbnailUrl: null,
  imageUrl: null,
  bggUrl: "https://boardgamegeek.com/boardgame/230802",
  minPlayers: 2,
  maxPlayers: 4,
  minPlaytimeMinutes: 30,
  maxPlaytimeMinutes: 45,
  bggRating: 7.7,
  complexityWeight: 1.8,
  categories: [{ bggId: 1009, name: "Abstract Strategy" }],
  mechanics: [{ bggId: 2041, name: "Tile Placement" }],
};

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
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ data: { games: [azul], expanding: false } }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
        ),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows the requested selection range and clears selected games", async () => {
    const onClearSelection = vi.fn();
    render(
      <OnboardingGamePicker
        locale="en"
        profile={INITIAL_PROFILE}
        selectedGames={[azul.bggId]}
        onToggle={vi.fn()}
        onClearSelection={onClearSelection}
        minimum={3}
        maximum={5}
        selectionLabel="favorite game"
      />,
    );

    expect(
      await screen.findByText("1 favorite game selected"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/ready|Optional/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Azul" }),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Clear selected games" }),
    );
    expect(onClearSelection).toHaveBeenCalledOnce();
  });

  it("fills in covers on refresh without replacing matches or changing their order", async () => {
    let hydrated = false;
    vi.mocked(fetch).mockImplementation(async (url) => {
      if (String(url).includes("/search?"))
        return Response.json({
          data: {
            games: hydrated
              ? [
                  { ...azul, bggId: 990003, primaryName: "New result" },
                  {
                    ...azul,
                    primaryName: "Space Azul",
                    imageUrl: "https://cf.geekdo-images.com/cover.png",
                  },
                ]
              : [
                  { ...azul, primaryName: "Space Azul" },
                  { ...azul, bggId: 990002, primaryName: "Space second" },
                ],
          },
        });
      return Response.json({ data: { games: [] } });
    });
    render(
      <OnboardingGamePicker
        locale="en"
        profile={INITIAL_PROFILE}
        selectedGames={[]}
        onToggle={vi.fn()}
      />,
    );
    await userEvent.type(screen.getByRole("searchbox"), "sp");
    const first = await screen.findByRole("button", { name: /Space Azul/ });
    expect(first.querySelector("img")).toBeNull();
    hydrated = true;
    fireEvent(window, new Event("focus"));
    await waitFor(() => expect(first.querySelector("img")).not.toBeNull());
    expect(
      [...document.querySelectorAll("button[aria-pressed]")].map((button) =>
        button.getAttribute("aria-label"),
      ),
    ).toEqual(["Space Azul", "Space second"]);
    expect(screen.queryByText("New result")).toBeNull();
  });

  it("keeps owned-game selection optional and toggles a catalog game", async () => {
    const onToggle = vi.fn();
    render(
      <OnboardingGamePicker
        locale="en"
        profile={INITIAL_PROFILE}
        selectedGames={[]}
        onToggle={onToggle}
        minimum={0}
        selectionLabel="owned game"
      />,
    );

    await userEvent.click(await screen.findByRole("button", { name: /Azul/ }));
    expect(screen.getByText("0 owned games selected")).toBeInTheDocument();
    expect(onToggle).toHaveBeenCalledWith(azul.bggId);
  });

  it("keeps short-query matches without covers and preserves title relevance", async () => {
    const games = Array.from({ length: 12 }, (_, index) => ({
      ...azul,
      bggId: 990100 + index,
      primaryName: `Space ${index}`,
      imageUrl: index < 6 ? "https://example.test/game.png" : null,
    }));
    vi.mocked(fetch).mockImplementation(async (url) =>
      url === "/api/catalog/browse"
        ? new Promise<Response>(() => undefined)
        : Response.json({ data: { games } }),
    );
    render(
      <OnboardingGamePicker
        locale="en"
        profile={INITIAL_PROFILE}
        selectedGames={[]}
        onToggle={vi.fn()}
      />,
    );
    await userEvent.type(screen.getByRole("searchbox"), "sp");
    expect(
      await screen.findByRole("button", { name: /Space 11/ }),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("button[aria-pressed]")).toHaveLength(12);
    expect(
      [...document.querySelectorAll("button[aria-pressed]")].map((button) =>
        button.getAttribute("aria-label"),
      ),
    ).toEqual(games.map((game) => game.primaryName));
    await userEvent.type(screen.getByRole("searchbox"), " ");
    expect(screen.queryByText("Loading games…")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Space 11" }),
    ).toBeInTheDocument();
  });
});
