import { render, screen } from "@testing-library/react";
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
    expect(screen.getByText("Choose 3–5 · 1 ready")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Clear selected games" }),
    );
    expect(onClearSelection).toHaveBeenCalledOnce();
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
});
