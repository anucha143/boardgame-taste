import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ProfileEmptyShelf, SharedTaste } from "./profile-extras";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";
const store = vi.hoisted(() => ({
  hydrated: true,
  authenticated: true,
  profile: {
    username: "owner",
    visibility: "public",
    showInterests: true,
    favoriteCategories: ["Fantasy"],
    favoriteMechanics: [],
  },
}));
vi.mock("@/modules/demo/store", () => ({ useDemoStore: () => store }));
const profile = {
  username: "visitor",
  visibility: "public",
  favoriteCategories: ["Fantasy"],
  favoriteMechanics: [],
} as unknown as PublicProfileProjection;
it("gives only the owner shelf and privacy shortcuts", () => {
  render(<ProfileEmptyShelf locale="en" username="owner" />);
  expect(
    screen.getByRole("link", { name: "Choose pinned games" }),
  ).toHaveAttribute("href", "/en/library#pinned-games");
});
it("shows common public interests and hides the comparison when your interests are private", () => {
  const { rerender } = render(<SharedTaste profile={profile} />);
  expect(screen.getByText("Fantasy")).toBeVisible();
  store.profile.showInterests = false;
  rerender(<SharedTaste profile={profile} />);
  expect(screen.queryByText("Fantasy")).toBeNull();
  store.profile.showInterests = true;
});
