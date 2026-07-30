import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { INITIAL_PLAYS, INITIAL_PROFILE } from "@/modules/demo/data";
import type { DemoPlay } from "@/modules/demo/types";

import { PlayForm } from "./play-form";

const storeMock = vi.hoisted(() => ({
  addPlay: vi.fn(),
  updatePlay: vi.fn(),
  dataMode: "supabase" as const,
  hydrated: true,
  profile: {
    displayName: "Player",
    username: "player",
    bio: "",
    area: "",
    timeZone: "Asia/Bangkok",
    experience: "unspecified" as const,
    playStyle: "unspecified" as const,
    openToInvites: false,
    visibility: "private" as const,
    showArea: false,
    showInterests: false,
    showLibrary: false,
    showRecentPlays: false,
    showContactLinks: false,
    contactLinks: [],
    preferredPlayers: [2, 4] as [number, number],
    preferredDuration: [30, 60] as [number, number],
    preferredComplexity: [1.5, 3] as [number, number],
    favoriteMechanics: [],
    favoriteCategories: [],
  },
}));

vi.mock("@/modules/demo/store", () => ({
  useDemoStore: () => storeMock,
}));

vi.mock("@/components/game-cover", () => ({
  GameCover: ({ game }: { game: { title: string } }) => (
    <span>{game.title} cover</span>
  ),
}));

describe("PlayForm acknowledged saves", () => {
  beforeEach(() => {
    window.localStorage.clear();
    storeMock.addPlay.mockReset();
    storeMock.updatePlay.mockReset();
    storeMock.hydrated = true;
    Object.assign(storeMock.profile, INITIAL_PROFILE);
  });

  it("waits until the remote account is hydrated before enabling save", () => {
    storeMock.hydrated = false;
    const { rerender } = render(
      <PlayForm locale="en" initialGameId={230802} />,
    );

    expect(
      screen.getByRole("button", { name: "Preparing account…" }),
    ).toBeDisabled();

    storeMock.hydrated = true;
    rerender(<PlayForm locale="en" initialGameId={230802} />);
    expect(screen.getByRole("button", { name: "Save play" })).toBeEnabled();
  });

  it("freezes edit fields and waits for remote confirmation before success", async () => {
    let resolveSave: ((play: DemoPlay) => void) | undefined;
    storeMock.updatePlay.mockImplementation(
      () =>
        new Promise<DemoPlay>((resolve) => {
          resolveSave = resolve;
        }),
    );
    const initialPlay = INITIAL_PLAYS[0];

    render(<PlayForm locale="en" initialPlay={initialPlay} />);
    await userEvent.click(screen.getByRole("button", { name: "Save play" }));

    const form = screen
      .getByRole("button", { name: "Saving play…" })
      .closest("form");
    const fields = form?.querySelector("[data-play-fields]");
    expect(form).toHaveAttribute("aria-busy", "true");
    expect(fields).toHaveAttribute("inert");
    expect(
      screen.queryByRole("heading", { name: "Play saved" }),
    ).not.toBeInTheDocument();

    await act(async () => {
      resolveSave?.({ ...initialPlay, durationMinutes: 99 });
    });

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Play saved" }),
      ).toBeInTheDocument(),
    );
    expect(storeMock.updatePlay).toHaveBeenCalledTimes(1);
  });
});
