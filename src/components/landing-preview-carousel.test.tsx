import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { LandingPreviewCarousel } from "./landing-preview-carousel";

describe("LandingPreviewCarousel", () => {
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
