import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProfileView } from "@/components/profile-view";
import { INITIAL_PROFILE } from "@/modules/demo/data";
import { projectPublicProfile } from "@/modules/profiles/privacy";

vi.mock("@/components/share-profile", () => ({
  ShareProfile: () => null,
}));
vi.mock("@/components/profile-safety-actions", () => ({
  ProfileSafetyActions: () => null,
}));

describe("ProfileView", () => {
  it("renders an ordered top-three play-style section", () => {
    const profile = projectPublicProfile(
      {
        ...INITIAL_PROFILE,
        playStyles: ["social", "strategic", "cooperative"],
        showPlayStyles: true,
      },
      [],
      [],
    );

    render(<ProfileView locale="en" profile={profile!} preview />);

    expect(
      screen.getByRole("heading", { name: "Top play styles" }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("listitem")
        .slice(0, 3)
        .map((item) => item.textContent),
    ).toEqual(["1Social", "2Strategic", "3Cooperative"]);
  });

  it("renders the first three ranked mechanics as numbered badges", () => {
    const profile = projectPublicProfile(
      {
        ...INITIAL_PROFILE,
        favoriteMechanics: [
          "Worker Placement",
          "Deck Building",
          "Open Drafting",
          "Set Collection",
        ],
        favoriteCategories: ["Strategy", "Adventure", "Fantasy"],
      },
      [],
      [],
    );
    expect(profile).not.toBeNull();

    render(<ProfileView locale="en" profile={profile!} preview />);

    const badges = within(screen.getByRole("list", { name: "Top mechanics" }))
      .getAllByRole("listitem")
      .map((badge) => badge.textContent);
    expect(badges).toEqual([
      "1Worker Placement",
      "2Deck Building",
      "3Open Drafting",
    ]);
    expect(screen.getByText("Set Collection")).toBeInTheDocument();
    expect(screen.getByText("Strategy")).toBeInTheDocument();
  });
});
