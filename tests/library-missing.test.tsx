import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { LibraryClient } from "../src/app/[locale]/library/library-client";
const lookup = vi.hoisted(() => vi.fn(() => new Map()));
vi.mock("@/modules/demo/store", () => ({
  useDemoStore: () => ({
    accountId: "missing-test",
    library: [
      {
        gameId: 999001,
        statuses: ["owned"],
        addedAt: "2026-01-01",
        updatedAt: "2026-01-01",
      },
    ],
    plays: [],
  }),
}));
vi.mock("@/modules/catalog/use-catalog-games", () => ({
  useCatalogGames: lookup,
}));
vi.mock("@/components/game-card", () => ({
  GameCard: () => <article>Loaded game</article>,
}));
it("keeps saved entries visible and supports retry while metadata is missing", () => {
  window.history.replaceState(null, "", "/en/library");
  render(<LibraryClient locale="en" />);
  expect(screen.getByRole("heading", { name: "Game #999001" })).toBeVisible();
  expect(screen.getByText(/Your saved entries are still here/)).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Pick a game for me" }),
  ).toBeDisabled();
  fireEvent.click(
    screen.getByRole("button", { name: "Retry game information" }),
  );
  expect(lookup).toHaveBeenLastCalledWith([999001], 1);
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "Unknown name" },
  });
  expect(screen.getByRole("heading", { name: "Game #999001" })).toBeVisible();
  expect(screen.getByText(/Title matching is not yet available/)).toBeVisible();
});
