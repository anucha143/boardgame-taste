import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HistoryClient } from "../src/app/[locale]/plays/history-client";
vi.mock("@/modules/demo/store", () => ({
  useDemoStore: () => ({ plays: [
    { id: "older", gameId: 1, playedOn: "2026-01-01", durationMinutes: 30 },
    { id: "newer", gameId: 2, playedOn: "2026-09-01", durationMinutes: 40 },
  ] }),
}));
vi.mock("@/modules/catalog/use-catalog-games", () => ({
  useCatalogGames: () => new Map([[1, { bggId: 1, title: "Known game" }]]),
}));
vi.mock("@/components/delete-play-dialog", () => ({ DeletePlayDialog: () => null }));
it("keeps unhydrated plays visible and orders the timeline newest first", () => {
  render(<HistoryClient locale="en" />);
  const titles = screen.getAllByRole("heading", { level: 2 }).map((node) => node.textContent);
  expect(titles).toEqual(["Game #2", "Known game"]);
  expect(screen.getAllByRole("link", { name: "Edit" })[0]).toHaveAttribute("href", "/en/plays/newer/edit");
});
