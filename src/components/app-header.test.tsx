import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/en/home",
}));
vi.mock("@/components/current-user-avatar", () => ({
  CurrentUserAvatar: ({ displayName }: { displayName: string }) => (
    <span>{displayName.slice(0, 2)}</span>
  ),
}));

import { AppHeader } from "@/components/app-header";
import { DemoProvider } from "@/modules/demo/store";

function renderHeader(forcePublic = false) {
  render(
    <DemoProvider dataMode="fixture">
      <AppHeader locale="en" forcePublic={forcePublic} />
    </DemoProvider>,
  );
}

describe("AppHeader", () => {
  it("uses the hydrated member navigation and account control", () => {
    renderHeader();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("button", { name: "Account menu" }),
    ).toBeInTheDocument();
  });

  it("keeps static fallback markup public until its session bundle mounts", () => {
    renderHeader(true);
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/en/auth/sign-in",
    );
    expect(
      screen.queryByRole("button", { name: "Account menu" }),
    ).not.toBeInTheDocument();
  });
});
