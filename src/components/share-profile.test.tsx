import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ShareProfile } from "./share-profile";

import { renderInviteCard } from "@/modules/profiles/invite-card";

import type { PublicProfileProjection } from "@/modules/profiles/privacy";

const state = vi.hoisted(() => ({
  authenticated: true,

  dataMode: "fixture",

  profile: { username: "owner" },

  library: [
    { gameId: 1, statuses: ["favorite"] },

    { gameId: 2, statuses: ["owned"] },
  ],
}));

vi.mock("@/modules/demo/store", () => ({ useDemoStore: () => state }));

vi.mock("@/modules/catalog/use-catalog-games", () => ({
  useCatalogGames: (ids: number[]) =>
    new Map(ids.map((id) => [id, { title: "Game " + id }])),
}));

vi.mock("@/modules/profiles/invite-card", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/modules/profiles/invite-card")>()),

  renderInviteCard: vi.fn(async () => new Blob(["png"], { type: "image/png" })),
}));

const profile: PublicProfileProjection = {
  username: "owner",

  displayName: "Owner",

  bio: "",

  visibility: "public",

  favoriteMechanics: [],

  favoriteCategories: [],

  recentPlays: [],

  games: [
    {
      bggId: 3,

      title: "Public game",

      year: null,

      pinned: false,

      statuses: ["favorite"],
    },
  ],
};

beforeEach(() => {
  state.profile.username = "owner";

  state.library = [
    { gameId: 1, statuses: ["favorite"] },

    { gameId: 2, statuses: ["owned"] },
  ];

  vi.spyOn(URL, "createObjectURL").mockImplementation(
    () => "blob:" + Math.random(),
  );

  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

  vi.mocked(renderInviteCard).mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();

  vi.unstubAllGlobals();
});

it("previews favorite and owned games separately and regenerates after reopening", async () => {
  render(
    <ShareProfile
      locale="en"

      url="https://example.test/en/u/owner"

      profile={profile}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Share profile" }));

  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: /Download favorite games/ }),
    ).toBeEnabled(),
  );

  expect(
    vi.mocked(renderInviteCard).mock.lastCall?.[0].games.map((g) => g.bggId),
  ).toEqual([1]);

  fireEvent.click(screen.getByRole("button", { name: "Games I love" }));

  expect(
    screen.getByRole("button", { name: /Download favorite games/ }),
  ).toBeEnabled();

  fireEvent.click(screen.getByRole("button", { name: "Games I can bring" }));

  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: /Download owned games/ }),
    ).toBeEnabled(),
  );

  expect(
    vi.mocked(renderInviteCard).mock.lastCall?.[0].games.map((g) => g.bggId),
  ).toEqual([2]);

  fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

  fireEvent.click(screen.getByRole("button", { name: "Share profile" }));

  expect(
    screen.getByRole("button", { name: /Download owned games/ }),
  ).toBeDisabled();

  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: /Download owned games/ }),
    ).toBeEnabled(),
  );
});

it("exports only the viewed public favorites when the viewer owns a different account", async () => {
  state.profile.username = "visitor";

  render(
    <ShareProfile
      locale="en"

      url="https://example.test/en/u/owner"

      profile={profile}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Share profile" }));

  await waitFor(() => expect(renderInviteCard).toHaveBeenCalled());

  expect(
    screen.queryByRole("button", { name: "Games I can bring" }),
  ).toBeNull();

  expect(
    vi.mocked(renderInviteCard).mock.lastCall?.[0].games.map((g) => g.bggId),
  ).toEqual([3]);
});

it("uses a custom invitation in the PNG and clipboard while keeping link-only copying", async () => {
  const writeText = vi.fn(async () => {});

  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });

  render(
    <ShareProfile
      locale="en"

      url="https://example.test/en/u/owner"

      profile={profile}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Share profile" }));

  fireEvent.change(
    screen.getByRole("textbox", { name: "Your invitation (optional)" }),

    { target: { value: "Game night this Friday!" } },
  );

  await waitFor(() =>
    expect(vi.mocked(renderInviteCard).mock.lastCall?.[0].message).toBe(
      "Game night this Friday!",
    ),
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Copy invitation + link" }),
  );

  await waitFor(() =>
    expect(writeText).toHaveBeenCalledWith(
      "Game night this Friday!\nhttps://example.test/en/u/owner",
    ),
  );

  fireEvent.click(screen.getByRole("button", { name: "Copy profile link" }));

  await waitFor(() =>
    expect(writeText).toHaveBeenLastCalledWith(
      "https://example.test/en/u/owner",
    ),
  );

  vi.unstubAllGlobals();
});

it("lets owners replace a selected game without exceeding nine or including another collection", async () => {
  state.library = Array.from({ length: 10 }, (_, index) => ({
    gameId: index + 1,

    statuses: ["favorite"],
  }));

  state.library.push({ gameId: 99, statuses: ["owned"] });

  render(
    <ShareProfile
      locale="en"

      url="https://example.test/en/u/owner"

      profile={profile}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Share profile" }));

  fireEvent.click(screen.getByText("Choose games - 9/9 selected"));

  expect(screen.getByRole("checkbox", { name: "Game 10" })).toBeDisabled();

  expect(screen.queryByRole("checkbox", { name: "Game 99" })).toBeNull();

  fireEvent.click(screen.getByRole("checkbox", { name: "Game 1" }));

  fireEvent.click(screen.getByRole("checkbox", { name: "Game 10" }));

  await waitFor(() =>
    expect(
      vi

        .mocked(renderInviteCard)

        .mock.lastCall?.[0].games.map((game) => game.bggId),
    ).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]),
  );
});
