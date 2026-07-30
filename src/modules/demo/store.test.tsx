import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AccountState } from "@/modules/account/state";

import { INITIAL_PLAYS, INITIAL_PROFILE } from "./data";
import { DemoProvider, useDemoStore } from "./store";
import type { DemoPlay } from "./types";

const basePlay = INITIAL_PLAYS[0];
const newPlay: Omit<DemoPlay, "id"> = {
  gameId: 230802,
  playedOn: "2026-07-30",
  durationMinutes: 35,
  playerCount: 2,
};

function accountState(overrides: Partial<AccountState> = {}): AccountState {
  return {
    library: [],
    plays: [basePlay],
    profile: { ...INITIAL_PROFILE },
    hiddenRecommendations: [],
    ...overrides,
  };
}

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
  });
}

function StoreHarness() {
  const { addPlay, hydrated, plays, profile, updatePlay } = useDemoStore();
  const [error, setError] = useState("");

  return (
    <>
      <output data-testid="hydrated">{String(hydrated)}</output>
      <output data-testid="profile-name">{profile.displayName}</output>
      <output data-testid="play-state">
        {plays
          .map((play) => `${play.id}:${play.durationMinutes ?? "none"}`)
          .join("|")}
      </output>
      <output data-testid="save-error">{error}</output>
      <button
        type="button"
        onClick={() => {
          void addPlay(newPlay).catch((caught: unknown) => {
            setError(caught instanceof Error ? caught.message : "error");
          });
        }}
      >
        Add test play
      </button>
      <button
        type="button"
        onClick={() => {
          void updatePlay(basePlay.id, { durationMinutes: 99 }).catch(
            (caught: unknown) => {
              setError(caught instanceof Error ? caught.message : "error");
            },
          );
        }}
      >
        Edit test play
      </button>
    </>
  );
}

async function renderHydratedStore() {
  render(
    <DemoProvider dataMode="supabase">
      <StoreHarness />
    </DemoProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("hydrated")).toHaveTextContent("true"),
  );
}

describe("DemoProvider acknowledged play saves", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("rejects saves queued during conflict reload and keeps authoritative state", async () => {
    const initial = accountState();
    const remotePlay: DemoPlay = {
      ...newPlay,
      id: "10000000-0000-4000-8000-000000000099",
      durationMinutes: 71,
    };
    const latest = accountState({
      plays: [remotePlay, basePlay],
      profile: { ...INITIAL_PROFILE, displayName: "Remote winner" },
    });
    let getCount = 0;
    let announceConflictReload: (() => void) | undefined;
    const conflictReloadStarted = new Promise<void>((resolve) => {
      announceConflictReload = resolve;
    });
    let resolveConflictReload: ((response: Response) => void) | undefined;
    const conflictReloadResponse = new Promise<Response>((resolve) => {
      resolveConflictReload = resolve;
    });
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "PUT") {
          return new Response(null, { status: 409 });
        }
        if (getCount++ === 0) {
          return jsonResponse({ data: initial, revision: 1 });
        }
        announceConflictReload?.();
        return conflictReloadResponse;
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    await renderHydratedStore();
    await userEvent.click(
      screen.getByRole("button", { name: "Add test play" }),
    );
    await conflictReloadStarted;
    await userEvent.click(
      screen.getByRole("button", { name: "Edit test play" }),
    );
    resolveConflictReload?.(jsonResponse({ data: latest, revision: 2 }));

    await waitFor(() =>
      expect(screen.getByTestId("save-error")).toHaveTextContent(
        "ACCOUNT_CONFLICT",
      ),
    );
    expect(screen.getByTestId("profile-name")).toHaveTextContent(
      "Remote winner",
    );
    expect(screen.getByTestId("play-state")).toHaveTextContent(
      `${remotePlay.id}:71`,
    );

    await new Promise((resolve) => window.setTimeout(resolve, 550));
    expect(
      fetchMock.mock.calls.filter(([, init]) => init?.method === "PUT"),
    ).toHaveLength(1);
  });

  it("rolls an edited play back when the server rejects the save", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "PUT") {
          return new Response(null, { status: 503 });
        }
        return jsonResponse({ data: accountState(), revision: 1 });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    await renderHydratedStore();
    await userEvent.click(
      screen.getByRole("button", { name: "Edit test play" }),
    );

    await waitFor(() =>
      expect(screen.getByTestId("save-error")).toHaveTextContent(
        "ACCOUNT_SAVE_FAILED",
      ),
    );
    expect(screen.getByTestId("play-state")).toHaveTextContent(
      `${basePlay.id}:${basePlay.durationMinutes}`,
    );
  });

  it("keeps the latest remote play when an edit conflicts", async () => {
    const latestPlay = { ...basePlay, durationMinutes: 77 };
    const latest = accountState({
      plays: [latestPlay],
      profile: { ...INITIAL_PROFILE, displayName: "Latest profile" },
    });
    let getCount = 0;
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "PUT") {
          return new Response(null, { status: 409 });
        }
        const payload =
          getCount++ === 0
            ? { data: accountState(), revision: 1 }
            : { data: latest, revision: 2 };
        return jsonResponse(payload);
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    await renderHydratedStore();
    await userEvent.click(
      screen.getByRole("button", { name: "Edit test play" }),
    );

    await waitFor(() =>
      expect(screen.getByTestId("save-error")).toHaveTextContent(
        "ACCOUNT_CONFLICT",
      ),
    );
    expect(screen.getByTestId("profile-name")).toHaveTextContent(
      "Latest profile",
    );
    expect(screen.getByTestId("play-state")).toHaveTextContent(
      `${basePlay.id}:77`,
    );
  });
});
