import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CategoryBrowser } from "./category-browser";
it("searches category names and selects through accessible buttons", () => {
  const select = vi.fn();
  render(
    <CategoryBrowser
      options={["Fantasy", "Card Game", "Science Fiction"]}
      selected="Fantasy"
      onChange={select}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "All available categories" }),
  );
  fireEvent.change(
    screen.getByRole("searchbox", { name: "Search categories" }),
    { target: { value: "card" } },
  );
  expect(screen.queryByRole("button", { name: "Fantasy" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Card Game" }));
  expect(select).toHaveBeenCalledWith("Card Game");
});
