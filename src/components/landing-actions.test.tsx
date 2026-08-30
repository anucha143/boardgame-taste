import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LandingActions } from "@/components/landing-actions";
import { DemoProvider } from "@/modules/demo/store";

describe("LandingActions", () => {
  it("keeps the packaged fixture fallback anonymous", () => {
    render(
      <DemoProvider dataMode="fixture">
        <LandingActions locale="en" staticFallback />
      </DemoProvider>,
    );

    expect(
      screen.getByRole("link", { name: "Create your profile" }),
    ).toHaveAttribute("href", "/en/auth/sign-up");
    expect(
      screen.queryByRole("link", { name: "Profile" }),
    ).not.toBeInTheDocument();
  });

  it("uses the hydrated fixture profile destination outside static fallback", () => {
    render(
      <DemoProvider dataMode="fixture">
        <LandingActions locale="en" />
      </DemoProvider>,
    );

    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute(
      "href",
      "/en/profile",
    );
  });
});
