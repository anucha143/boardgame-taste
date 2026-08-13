import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { LandingPreviewCarousel } from "./landing-preview-carousel";
import { DEMO_GAMES } from "@/modules/demo/data";

describe("LandingPreviewCarousel", () => {
  it("uses real cover images for every game shown in the profile previews", () => {
    const previewGameIndexes = [0, 1, 2, 4];

    for (const index of previewGameIndexes) {
      expect(DEMO_GAMES[index]?.imageUrl).toMatch(
        /^https:\/\/cf\.geekdo-images\.com\//,
      );
    }
  });

  it("cycles through finder, taste profile, and owned collection previews", async () => {
    const user = userEvent.setup();
    render(<LandingPreviewCarousel />);

    expect(
      screen.getByRole("heading", { name: "Find a game for tonight" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next preview" }));
    expect(
      screen.getByRole("heading", { name: "Show your board game taste" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next preview" }));
    expect(
      screen.getByRole("heading", { name: "Share the games you own" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next preview" }));
    expect(
      screen.getByRole("heading", { name: "Find a game for tonight" }),
    ).toBeInTheDocument();
  });
});
