import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GameCard } from "./game-card";
vi.mock("./game-status-picker", () => ({ GameStatusPicker: () => null }));
for (const layout of ["list", "grid"] as const) {
  it(`shows one rating in ${layout} and none for missing ratings`, () => {
    const game = { bggId: 1, title: "Test game", year: null, bggRating: 8.6 };
    const { rerender } = render(
      <GameCard locale="en" game={game} layout={layout} />,
    );
    expect(screen.getAllByText("BGG 8.6")).toHaveLength(1);
    rerender(
      <GameCard
        locale="en"
        game={{ ...game, bggRating: null }}
        layout={layout}
      />,
    );
    expect(screen.queryByText(/BGG \d/)).toBeNull();
  });
}
