import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { LibraryClient } from "../src/app/[locale]/library/library-client";
vi.mock("@/modules/demo/store", () => ({
  useDemoStore: () => ({
    accountId: "test-library",
    library: [1, 2, 3].map((id) => ({
      gameId: id,
      statuses: id === 3 ? ["disliked"] : ["owned"],
      addedAt: "2026-01-01",
      updatedAt: "2026-01-01",
    })),
    plays: [],
  }),
}));
vi.mock("@/modules/catalog/use-catalog-games", () => ({
  useCatalogGames: () =>
    new Map([
      [1, { bggId: 1, title: "Alpha", year: 2020, playtime: [20, 90] }],
      [2, { bggId: 2, title: "Beta", year: 2020, playtime: [10, 20] }],
      [3, { bggId: 3, title: "Gamma", year: 2020 }],
    ]),
}));
vi.mock("@/components/game-card", () => ({
  GameCard: ({ game }: { game: { title: string } }) => (
    <article>{game.title}</article>
  ),
}));
beforeEach(() => {
  window.history.replaceState(null, "", "/en/library");
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("sorts by duration with unknown details last", () => {
  render(<LibraryClient locale="en" />);
  fireEvent.change(screen.getByRole("combobox", { name: "Sort games" }), {
    target: { value: "short" },
  });
  expect(screen.getAllByRole("article").map((x) => x.textContent)).toEqual([
    "Beta",
    "Alpha",
    "Gamma",
  ]);
});
it("picks only eligible filtered games and offers a different next pick", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  render(<LibraryClient locale="en" />);
  const panel = within(
    screen.getByRole("region", { name: "Choose from your saved games" }),
  );
  fireEvent.click(panel.getByRole("button", { name: "Pick a game for me" }));
  expect(panel.getByRole("article")).toHaveTextContent("Alpha");
  fireEvent.click(panel.getByRole("button", { name: "Pick another game" }));
  expect(panel.getByRole("article")).toHaveTextContent("Beta");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "Gamma" },
  });
  expect(
    panel.getByRole("button", { name: "Pick a game for me" }),
  ).toBeDisabled();
  expect(panel.queryByRole("article")).toBeNull();
});

it("uses the upper time estimate when choosing a game for tonight", () => {
  render(<LibraryClient locale="en" />);
  const panel = within(
    screen.getByRole("region", { name: "Choose from your saved games" }),
  );
  fireEvent.change(panel.getByRole("combobox", { name: "Time available" }), {
    target: { value: "30" },
  });
  fireEvent.click(panel.getByRole("button", { name: "Pick a game for me" }));
  expect(panel.getByRole("article")).toHaveTextContent("Beta");
  expect(panel.getByRole("status")).toHaveTextContent("1 choices");
});
it("keeps a shortlist after the view is remounted", () => {
  const { unmount } = render(<LibraryClient locale="en" />);
  fireEvent.click(screen.getAllByRole("button", { name: "Add to tonight" })[0]);
  expect(
    screen.getByRole("region", { name: "Tonight's shortlist" }),
  ).toHaveTextContent("Alpha");
  unmount();
  render(<LibraryClient locale="en" />);
  expect(
    screen.getByRole("region", { name: "Tonight's shortlist" }),
  ).toHaveTextContent("Alpha");
});
