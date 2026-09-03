import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { INITIAL_PROFILE } from "@/modules/demo/data";
import { onboardingStepKey } from "@/modules/onboarding/progress";

const mocks = vi.hoisted(() => ({ store: vi.fn() }));
vi.mock("@/modules/demo/store", () => ({ useDemoStore: mocks.store }));
vi.mock("@/modules/catalog/use-catalog-games", () => ({
  useCatalogGames: () => new Map(),
}));
vi.mock("@/components/avatar-uploader", () => ({ AvatarUploader: () => null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
import { OnboardingClient } from "./onboarding-client";

beforeEach(() => {
  window.localStorage.setItem(onboardingStepKey("test-owner"), "1");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ data: { games: [] } })),
  );
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

it.each([{ owned: [] as number[] }, { owned: [990009] }])(
  "continues with incomplete games and keeps existing owned selections $owned separate",
  async ({ owned }) => {
    mocks.store.mockReturnValue({
      accountId: "test-owner",
      hydrated: true,
      authenticated: true,
      dataMode: "fixture",
      syncStatus: "saved",
      profile: {
        ...INITIAL_PROFILE,
        favoriteMechanics: [],
        favoriteCategories: [],
      },
      library: [
        ...[990001, 990002, 990003].map((gameId) => ({
          gameId,
          statuses: ["favorite"],
        })),
        ...owned.map((gameId) => ({ gameId, statuses: ["owned"] })),
      ],
      updateProfile: vi.fn(),
      toggleStatus: vi.fn(),
      plays: [],
      completeOnboarding: vi.fn(),
    });
    render(<OnboardingClient locale="en" />);
    await screen.findByRole("heading", { name: "Choose 3–5 games you enjoy" });
    expect(
      await screen.findByText("3 favorite games selected"),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByRole("heading", { name: "Rank the mechanics you like" });
    expect(
      await screen.findByText("You can continue without mechanic badges"),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByRole("heading", { name: "Which games do you own?" });
    expect(
      await screen.findByText(
        `${owned.length} owned game${owned.length === 1 ? "" : "s"} selected`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  },
);
