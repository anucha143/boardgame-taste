import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLayoutEffect, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AccountState } from "@/modules/account/state";

const mocks = vi.hoisted(() => ({
  createBrowserClient: vi.fn(),
  loadAccountStateDirect: vi.fn(),
  rpc: vi.fn(),
  signOut: vi.fn(),
  authStateChanged: undefined as
    ((event: string, session: unknown) => void) | undefined,
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: mocks.createBrowserClient,
}));
vi.mock("@/modules/account/repository.client", () => ({
  loadAccountStateDirect: mocks.loadAccountStateDirect,
}));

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

function StoreHarness() {
  const {
    addPlay,
    authenticated,
    hydrated,
    plays,
    profile,
    signOut,
    updatePlay,
    saveProfile,
  } = useDemoStore();
  const [error, setError] = useState("");
  const [profileSave, setProfileSave] = useState("idle");

  return (
    <>
      <output data-testid="hydrated">{String(hydrated)}</output>
      <output data-testid="authenticated">{String(authenticated)}</output>
      <output data-testid="profile-name">{profile.displayName}</output>
      <output data-testid="play-state">
        {plays
          .map((play) => `${play.id}:${play.durationMinutes ?? "none"}`)
          .join("|")}
      </output>
      <output data-testid="save-error">{error}</output>
      <output data-testid="profile-save">{profileSave}</output>
      <button
        type="button"
        onClick={() => {
          setProfileSave("pending");
          void saveProfile({ displayName: "Saved name" })
            .then(() => setProfileSave("confirmed"))
            .catch(() => setProfileSave("failed"));
        }}
      >
        Save profile test
      </button>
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
      <button
        type="button"
        onClick={() => void signOut().catch(() => undefined)}
      >
        Sign out test
      </button>
    </>
  );
}

function PinHarness() {
  const { library, savePin, hydrated } = useDemoStore();
  const [result, setResult] = useState("idle");
  return (
    <>
      <output data-testid="hydrated">{String(hydrated)}</output>
      <output data-testid="pins">{JSON.stringify(library)}</output>
      <output data-testid="pin-result">{result}</output>
      <button
        onClick={() => {
          setResult("pending");
          void savePin(
            230802,
            !library.find((entry) => entry.gameId === 230802)?.pinned,
          )
            .then(() => setResult("saved"))
            .catch(() => setResult("failed"));
        }}
      >
        Toggle pin
      </button>
    </>
  );
}

function ImmediateHydratedSaveHarness() {
  const { addPlay, hydrated } = useDemoStore();
  const started = useRef(false);

  useLayoutEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    void addPlay(newPlay);
  }, [addPlay, hydrated]);

  return <output data-testid="hydrated">{String(hydrated)}</output>;
}

function PreferenceSaveHarness() {
  const { hydrated, updateProfile } = useDemoStore();
  const started = useRef(false);

  useLayoutEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    updateProfile({
      favoriteMechanics: ["Tile Placement"],
      favoriteCategories: ["Puzzle"],
    });
  }, [hydrated, updateProfile]);

  return <output data-testid="hydrated">{String(hydrated)}</output>;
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

describe("DemoProvider direct RLS account saves", () => {
  beforeEach(() => {
    window.localStorage.clear();
    const client = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "11111111-1111-4111-8111-111111111111" } },
          error: null,
        }),
        getSession: vi.fn().mockResolvedValue({
          data: { session: { access_token: "test-access-token" } },
          error: null,
        }),
        mfa: {
          getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
            data: { currentLevel: "aal1", nextLevel: "aal1" },
            error: null,
          }),
        },
        signOut: mocks.signOut,
        onAuthStateChange: vi.fn().mockImplementation((callback) => {
          mocks.authStateChanged = callback;
          return { data: { subscription: { unsubscribe: vi.fn() } } };
        }),
      },
      rpc: mocks.rpc,
    };
    mocks.createBrowserClient.mockReturnValue(client);
    mocks.rpc.mockResolvedValue({ data: 2, error: null });
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.authStateChanged = undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: {} }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("confirms pins only after persistence and preserves Owned when unpinning", async () => {
    const entry = {
      gameId: 230802,
      statuses: ["owned"],
      addedAt: "2026-09-01T00:00:00.000Z",
      updatedAt: "2026-09-01T00:00:00.000Z",
    };
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState({
        library: [entry as AccountState["library"][number]],
      }),
      revision: 1,
    });
    let finish!: (value: unknown) => void;
    mocks.rpc.mockImplementation((name) =>
      name === "save_account_state_v7"
        ? new Promise((resolve) => {
            finish = resolve;
          })
        : Promise.resolve({ data: true, error: null }),
    );
    render(
      <DemoProvider dataMode="supabase">
        <PinHarness />
      </DemoProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("hydrated")).toHaveTextContent("true"),
    );
    await userEvent.click(screen.getByText("Toggle pin"));
    await waitFor(() => expect(finish).toBeDefined());
    expect(screen.getByTestId("pin-result")).toHaveTextContent("pending");
    expect(screen.getByTestId("pins")).not.toHaveTextContent('"pinned":true');
    await act(async () => finish({ data: 2, error: null }));
    expect(screen.getByTestId("pins")).toHaveTextContent('"pinned":true');
    expect(screen.getByTestId("pins")).toHaveTextContent('"owned"');
    mocks.rpc.mockResolvedValue({ data: 3, error: null });
    await userEvent.click(screen.getByText("Toggle pin"));
    await waitFor(() =>
      expect(screen.getByTestId("pins")).toHaveTextContent('"pinned":false'),
    );
    expect(screen.getByTestId("pins")).toHaveTextContent('"owned"');
    expect(screen.getByTestId("pins")).not.toHaveTextContent('"favorite"');
  });

  it("rejects a seventh pin without changing saved statuses", async () => {
    const library: AccountState["library"] = [1, 2, 3, 4, 5, 6, 230802].map(
      (gameId, index) => ({
        gameId,
        statuses: ["owned"],
        pinned: index < 6,
        pinPosition: index < 6 ? index + 1 : undefined,
        addedAt: "2026-09-01T00:00:00.000Z",
        updatedAt: "2026-09-01T00:00:00.000Z",
      }),
    );
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState({ library }),
      revision: 1,
    });
    render(
      <DemoProvider dataMode="supabase">
        <PinHarness />
      </DemoProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("hydrated")).toHaveTextContent("true"),
    );
    await userEvent.click(screen.getByText("Toggle pin"));
    await waitFor(() =>
      expect(screen.getByTestId("pin-result")).toHaveTextContent("failed"),
    );
    expect(JSON.parse(screen.getByTestId("pins").textContent!)).toEqual(
      library.map((entry) => JSON.parse(JSON.stringify(entry))),
    );
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("does not publish a pin when the server rejects saving", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState({
        library: [
          {
            gameId: 230802,
            statuses: ["favorite"],
            addedAt: "2026-09-01T00:00:00.000Z",
            updatedAt: "2026-09-01T00:00:00.000Z",
          },
        ],
      }),
      revision: 1,
    });
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "XX000" } });
    render(
      <DemoProvider dataMode="supabase">
        <PinHarness />
      </DemoProvider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("hydrated")).toHaveTextContent("true"),
    );
    await userEvent.click(screen.getByText("Toggle pin"));
    await waitFor(() =>
      expect(screen.getByTestId("pin-result")).toHaveTextContent("failed"),
    );
    expect(screen.getByTestId("pins")).not.toHaveTextContent('"pinned":true');
    expect(screen.getByTestId("pins")).toHaveTextContent('"favorite"');
  });

  it("waits for the exact profile save RPC before confirming", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState(),
      revision: 1,
    });
    let finish!: (value: unknown) => void;
    mocks.rpc.mockImplementation((name) =>
      name === "save_account_state_v7"
        ? new Promise((resolve) => {
            finish = resolve;
          })
        : Promise.resolve({ data: true, error: null }),
    );
    await renderHydratedStore();
    await userEvent.click(
      screen.getByRole("button", { name: "Save profile test" }),
    );
    await waitFor(() => expect(finish).toBeDefined());
    expect(screen.getByTestId("profile-save")).toHaveTextContent("pending");
    await act(async () => finish({ data: 2, error: null }));
    expect(screen.getByTestId("profile-save")).toHaveTextContent("confirmed");
  });
  it("rejects a failed profile save instead of confirming optimistic state", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState(),
      revision: 1,
    });
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "500" } });
    await renderHydratedStore();
    await userEvent.click(
      screen.getByRole("button", { name: "Save profile test" }),
    );
    await waitFor(() =>
      expect(screen.getByTestId("profile-save")).toHaveTextContent("failed"),
    );
  });

  it("retains the loaded account when saving immediately after hydration", async () => {
    const initial = accountState({
      library: [
        {
          gameId: 266192,
          statuses: ["favorite"],
          addedAt: "2026-07-01T00:00:00.000Z",
          updatedAt: "2026-07-01T00:00:00.000Z",
        },
      ],
      profile: { ...INITIAL_PROFILE, displayName: "Loaded gamer" },
    });
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: initial,
      revision: 1,
    });

    render(
      <DemoProvider dataMode="supabase">
        <ImmediateHydratedSaveHarness />
      </DemoProvider>,
    );

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith(
        "save_account_state_v7",
        expect.anything(),
      ),
    );
    const savedBody = mocks.rpc.mock.calls.find(
      ([name]) => name === "save_account_state_v7",
    )?.[1].p_state as AccountState;
    expect(savedBody.profile.displayName).toBe("Loaded gamer");
    expect(savedBody.library).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ gameId: 266192 }),
        expect.objectContaining({ gameId: newPlay.gameId }),
      ]),
    );
    expect(savedBody.plays).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: basePlay.id }),
        expect.objectContaining({ gameId: newPlay.gameId }),
      ]),
    );
  });

  it("prepares indexed game identities without waiting for full metadata", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState(),
      revision: 1,
    });
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "hydrating" }), {
          status: 202,
          headers: { "retry-after": "0" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { bggId: newPlay.gameId } }), {
          status: 200,
        }),
      );

    await renderHydratedStore();
    await userEvent.click(
      screen.getByRole("button", { name: "Add test play" }),
    );

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith(
        "save_account_state_v7",
        expect.anything(),
      ),
    );
    const catalogCalls = fetchMock.mock.calls.filter(
      ([url]) => url === `/api/catalog/games/${newPlay.gameId}`,
    );
    expect(catalogCalls).toHaveLength(0);
    expect(mocks.rpc.mock.calls[0]).toEqual([
      "prepare_library_game",
      { p_bgg_id: newPlay.gameId },
    ]);
  });

  it("prepares newly selected taxonomy metadata before the direct RPC", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState({
        profile: {
          ...INITIAL_PROFILE,
          favoriteMechanics: [],
          favoriteCategories: [],
        },
      }),
      revision: 1,
    });

    render(
      <DemoProvider dataMode="supabase">
        <PreferenceSaveHarness />
      </DemoProvider>,
    );

    await waitFor(() => expect(mocks.rpc).toHaveBeenCalled(), {
      timeout: 2_000,
    });
    const fetchMock = vi.mocked(fetch);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/catalog/preferences",
      expect.objectContaining({ method: "POST" }),
    );
    expect(fetchMock.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.rpc.mock.invocationCallOrder[0]!,
    );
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
    let announceConflictReload: (() => void) | undefined;
    const conflictReloadStarted = new Promise<void>((resolve) => {
      announceConflictReload = resolve;
    });
    let resolveConflictReload:
      ((value: { state: AccountState; revision: number }) => void) | undefined;
    const conflictReload = new Promise<{
      state: AccountState;
      revision: number;
    }>((resolve) => {
      resolveConflictReload = resolve;
    });
    mocks.loadAccountStateDirect
      .mockResolvedValueOnce({ state: initial, revision: 1 })
      .mockImplementationOnce(async () => {
        announceConflictReload?.();
        return conflictReload;
      });
    mocks.rpc.mockResolvedValue({ data: null, error: null });

    await renderHydratedStore();
    await userEvent.click(
      screen.getByRole("button", { name: "Add test play" }),
    );
    await conflictReloadStarted;
    await userEvent.click(
      screen.getByRole("button", { name: "Edit test play" }),
    );
    resolveConflictReload?.({ state: latest, revision: 2 });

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
      mocks.rpc.mock.calls.filter(([name]) => name === "save_account_state_v7"),
    ).toHaveLength(1);
  });

  it("rolls an edited play back when Supabase rejects the save", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState(),
      revision: 1,
    });
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "PGRST500" },
    });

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
    mocks.loadAccountStateDirect
      .mockResolvedValueOnce({ state: accountState(), revision: 1 })
      .mockResolvedValueOnce({ state: latest, revision: 2 });
    mocks.rpc.mockResolvedValue({ data: null, error: null });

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

  it("clears authenticated account state before server sign-out completes", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState({
        profile: { ...INITIAL_PROFILE, displayName: "Signed-in player" },
      }),
      revision: 1,
    });
    let finishSignOut: ((value: { error: null }) => void) | undefined;
    mocks.signOut.mockImplementationOnce(
      () =>
        new Promise<{ error: null }>((resolve) => {
          finishSignOut = resolve;
        }),
    );

    await renderHydratedStore();
    expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    expect(screen.getByTestId("profile-name")).toHaveTextContent(
      "Signed-in player",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Sign out test" }),
    );

    await waitFor(() =>
      expect(screen.getByTestId("authenticated")).toHaveTextContent("false"),
    );
    expect(screen.getByTestId("profile-name")).toHaveTextContent("Player");
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });

    finishSignOut?.({ error: null });
  });

  it("does not restore private state when an in-flight save finishes after logout", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState({
        profile: { ...INITIAL_PROFILE, displayName: "Signed-in player" },
      }),
      revision: 1,
    });
    let finishSave:
      ((value: { data: number; error: null }) => void) | undefined;
    mocks.rpc.mockImplementationOnce(
      () =>
        new Promise<{ data: number; error: null }>((resolve) => {
          finishSave = resolve;
        }),
    );

    await renderHydratedStore();
    await userEvent.click(
      screen.getByRole("button", { name: "Add test play" }),
    );
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledOnce());

    await userEvent.click(
      screen.getByRole("button", { name: "Sign out test" }),
    );
    await waitFor(() =>
      expect(screen.getByTestId("authenticated")).toHaveTextContent("false"),
    );

    act(() => finishSave?.({ data: 2, error: null }));
    await waitFor(() =>
      expect(screen.getByTestId("save-error")).toHaveTextContent(
        "ACCOUNT_CONFLICT",
      ),
    );
    expect(screen.getByTestId("profile-name")).toHaveTextContent("Player");
    expect(mocks.loadAccountStateDirect).toHaveBeenCalledOnce();
  });

  it("clears authenticated data when Supabase reports an expired session", async () => {
    mocks.loadAccountStateDirect.mockResolvedValue({
      state: accountState({
        profile: { ...INITIAL_PROFILE, displayName: "Expired player" },
      }),
      revision: 1,
    });

    await renderHydratedStore();
    expect(screen.getByTestId("authenticated")).toHaveTextContent("true");

    act(() => mocks.authStateChanged?.("SIGNED_OUT", null));

    await waitFor(() =>
      expect(screen.getByTestId("authenticated")).toHaveTextContent("false"),
    );
    expect(screen.getByTestId("profile-name")).toHaveTextContent("Player");
  });
});
