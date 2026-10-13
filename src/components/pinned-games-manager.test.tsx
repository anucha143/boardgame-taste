import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PinnedGamesManager } from "./pinned-games-manager";
const store = vi.hoisted(() => ({
  accountId: "first",
  hydrated: true,
  authenticated: true,
  library: [{ gameId: 99, statuses: ["owned"], pinned: false }],
  savePin: vi.fn(),
}));
vi.mock("@/modules/demo/store", () => ({ useDemoStore: () => store }));
beforeEach(() => {
  store.accountId = "first";
  store.library = [{ gameId: 99, statuses: ["owned"], pinned: false }];
  store.savePin.mockReset();
});
it("supports missing metadata and reports a failed save without success", async () => {
  store.savePin.mockRejectedValue(new Error("offline"));
  render(<PinnedGamesManager catalog={new Map()} />);
  fireEvent.click(screen.getByRole("button", { name: "Pin Game #99" }));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save"),
  );
  expect(store.savePin).toHaveBeenCalledWith(99, true);
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(screen.getByRole("button", { name: "Pin Game #99" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});
it("resets search and feedback when the account changes and handles an empty library", () => {
  const { rerender } = render(<PinnedGamesManager catalog={new Map()} />);
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "absent" },
  });
  expect(screen.getByText("No saved games match your search.")).toBeVisible();
  store.accountId = "second";
  store.library = [];
  rerender(<PinnedGamesManager catalog={new Map()} />);
  expect(screen.getByRole("textbox")).toHaveValue("");
  expect(
    screen.getByText("Save a game to your library to choose your first pin."),
  ).toBeVisible();
});
