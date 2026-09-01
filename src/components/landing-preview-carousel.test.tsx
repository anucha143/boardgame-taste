import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/game-cover", () => ({
  GameCover: ({ game }: { game: { title: string } }) => (
    <span data-testid="game-cover">{game.title}</span>
  ),
}));

import { LandingPreviewCarousel } from "@/components/landing-preview-carousel";

describe("LandingPreviewCarousel", () => {
  it("cycles through all previews and wraps in both directions", async () => {
    const user = userEvent.setup();
    render(<LandingPreviewCarousel />);

    expect(
      screen.queryByText("Use the arrows to explore all three features."),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Find a game for tonight" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous preview" }));
    expect(
      screen.getByRole("heading", { name: "Share the games you own" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next preview" }));
    expect(
      screen.getByRole("heading", { name: "Find a game for tonight" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Show preview: Show your board game taste",
      }),
    );
    expect(
      screen.getByRole("heading", { name: "Show your board game taste" }),
    ).toBeInTheDocument();
  });

  it("exposes named, keyboard-operable controls", async () => {
    const user = userEvent.setup();
    render(<LandingPreviewCarousel />);

    const next = screen.getByRole("button", { name: "Next preview" });
    next.focus();
    await user.keyboard("{Enter}");

    expect(next).toHaveFocus();
    expect(
      screen.getByRole("heading", { name: "Show your board game taste" }),
    ).toBeInTheDocument();
  });
});
