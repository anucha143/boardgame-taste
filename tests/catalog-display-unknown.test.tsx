import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { GameCard } from "../src/components/game-card";
vi.mock("@/components/game-status-picker", () => ({
  GameStatusPicker: () => null,
}));
vi.mock("next/link", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));
afterEach(cleanup);
it("does not describe unknown zero values as easy or zero minutes", () => {
  render(
    <GameCard
      locale="en"
      layout="list"
      game={{
        bggId: 123,
        title: "Sample",
        year: null,
        complexity: 0,
        playtime: [0, 0],
        categories: ["Children&#039;s Game"],
        detailAvailable: false,
      }}
    />,
  );
  expect(screen.queryByText(/0.0\/5/)).toBeNull();
  expect(screen.queryByText(/0–0 min/)).toBeNull();
  expect(screen.getByText("Children's Game")).toBeVisible();
  expect(screen.getByText("Details not available yet")).toBeVisible();
});
