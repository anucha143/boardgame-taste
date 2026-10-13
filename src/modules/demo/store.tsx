"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createClient as createBrowserClient } from "@/lib/supabase/client";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { parseAccountState, type AccountState } from "@/modules/account/state";
import { loadAccountStateDirect } from "@/modules/account/repository.client";
import { trackProductEvent } from "@/lib/product-events.client";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";
import type { Database } from "@/types/database.generated";

import {
  changeLibraryStatus,
  undoLibraryStatus,
  type StatusChange,
} from "./status-change";
import { INITIAL_LIBRARY, INITIAL_PLAYS, INITIAL_PROFILE } from "./data";
import type { DemoPlay, DemoProfile, GameStatus, LibraryEntry } from "./types";

export type DataMode = "fixture" | "supabase";
export type SyncStatus = "idle" | "syncing" | "saved" | "error";

interface DemoStore extends AccountState {
  dataMode: DataMode;
  accountId: string | null;
  authenticated: boolean;
  signingOut: boolean;
  hydrated: boolean;
  syncStatus: SyncStatus;
  toggleStatus: (gameId: number, status: GameStatus) => void;
  updateLibraryEntry: (
    gameId: number,
    patch: Partial<Omit<LibraryEntry, "gameId" | "addedAt" | "updatedAt">>,
  ) => void;
  savePin: (gameId: number, pinned: boolean) => Promise<void>;
  setPinPosition: (gameId: number, position: number) => void;
  addPlay: (play: Omit<DemoPlay, "id">) => Promise<DemoPlay>;
  updatePlay: (
    playId: string,
    patch: Partial<Omit<DemoPlay, "id">>,
  ) => Promise<DemoPlay>;
  deletePlay: (playId: string) => void;
  updateProfile: (patch: Partial<DemoProfile>) => void;
  saveProfile: (patch: Partial<DemoProfile>) => Promise<void>;
  completeOnboarding: (
    profile: DemoProfile,
    favoriteGameIds: number[],
    ownedGameIds: number[],
  ) => Promise<boolean>;
  hideRecommendation: (gameId: number) => void;
  restoreRecommendation: (gameId: number) => void;
  retrySync: () => void;
  resetDemo: () => void;
  signOut: () => Promise<void>;
}

const STORAGE_KEY = "meeplemate-demo-v1";
const defaultState: AccountState = {
  library: INITIAL_LIBRARY,
  plays: INITIAL_PLAYS,
  profile: INITIAL_PROFILE,
  hiddenRecommendations: [],
};
const emptyRemoteState: AccountState = {
  library: [],
  plays: [],
  profile: {
    displayName: "Player",
    username: "player",
    bio: "",
    area: "",
    timeZone:
      globalThis.Intl?.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
    experience: "unspecified",
    playStyle: "unspecified",
    playStyles: [],
    openToInvites: false,
    visibility: "private",
    showArea: false,
    showInterests: false,
    showPlayStyles: false,
    showLibrary: false,
    showRecentPlays: false,
    showContactLinks: false,
    contactLinks: [],
    preferredPlayers: [2, 4],
    preferredDuration: [30, 60],
    preferredComplexity: [1.5, 3],
    favoriteMechanics: [],
    favoriteCategories: [],
  },
  hiddenRecommendations: [],
};

const DemoStoreContext = createContext<DemoStore | null>(null);

class AccountSyncError extends Error {
  constructor(
    readonly code:
      | "ACCOUNT_CONFLICT"
      | "ACCOUNT_CONFLICT_RELOAD_FAILED"
      | "ACCOUNT_SAVE_FAILED"
      | "AUTH_REQUIRED",
  ) {
    super(code);
    this.name = "AccountSyncError";
  }
}

function isResolvedAccountConflict(error: unknown) {
  return error instanceof AccountSyncError && error.code === "ACCOUNT_CONFLICT";
}

function parsePersistedState(value: string): AccountState | null {
  try {
    const parsed = JSON.parse(value) as Partial<AccountState>;
    if (
      !Array.isArray(parsed.library) ||
      !Array.isArray(parsed.plays) ||
      !parsed.profile ||
      !Array.isArray(parsed.hiddenRecommendations)
    ) {
      return null;
    }
    return parseAccountState({
      ...parsed,
      library: parsed.library.map((entry) => ({
        ...entry,
        updatedAt: entry.updatedAt ?? entry.addedAt,
      })),
    });
  } catch {
    return null;
  }
}

function currentLocale() {
  return "en";
}

function redirectToSignIn() {
  const locale = currentLocale();
  const next = `${window.location.pathname}${window.location.search}`;
  window.location.assign(
    `/${locale}/auth/sign-in?next=${encodeURIComponent(next)}`,
  );
}

function redirectToMfa() {
  const locale = currentLocale();
  const next = `${window.location.pathname}${window.location.search}`;
  window.location.assign(
    `/${locale}/auth/mfa?next=${encodeURIComponent(next)}`,
  );
}

function accountGameIds(state: AccountState) {
  return [
    ...new Set([
      ...state.library.map((entry) => entry.gameId),
      ...state.plays.map((play) => play.gameId),
    ]),
  ];
}

function accountPreferenceKeys(state: AccountState) {
  return [
    ...state.profile.favoriteMechanics.map((name) => `mechanic:${name}`),
    ...state.profile.favoriteCategories.map((name) => `category:${name}`),
  ];
}

async function prepareCatalogGameForDirectSave(
  supabase: SupabaseClient<Database>,
  bggId: number,
) {
  const prepared = await supabase.rpc("prepare_library_game", {
    p_bgg_id: bggId,
  });
  if (prepared.error) throw new AccountSyncError("ACCOUNT_SAVE_FAILED");
  if (prepared.data) return;
  const maxAttempts = 4;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(`/api/catalog/games/${bggId}`, {
        headers: { accept: "application/json" },
      });
    } catch {
      throw new AccountSyncError("ACCOUNT_SAVE_FAILED");
    }
    if (response.status === 200) return;
    if (response.status !== 202 || attempt === maxAttempts - 1) {
      throw new AccountSyncError("ACCOUNT_SAVE_FAILED");
    }

    const retryAfterSeconds = Number(response.headers.get("retry-after"));
    const delayMs = Number.isFinite(retryAfterSeconds)
      ? Math.min(2_000, Math.max(0, retryAfterSeconds * 1_000))
      : 1_000;
    await new Promise((resolve) => window.setTimeout(resolve, delayMs));
  }
}

export function DemoProvider({
  children,
  dataMode = "fixture",
  requireAuth = false,
}: {
  children: ReactNode;
  dataMode?: DataMode;
  requireAuth?: boolean;
}) {
  const [state, setState] = useState<AccountState>(
    dataMode === "fixture" ? defaultState : emptyRemoteState,
  );
  const stateRef = useRef(state);
  const [hydrated, setHydrated] = useState(false);
  const [authenticated, setAuthenticated] = useState(dataMode === "fixture");
  const [signingOut, setSigningOut] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(
    dataMode === "fixture" ? "fixture" : null,
  );
  const [undoChange, setUndoChange] = useState<
    (StatusChange & { epoch: number }) | null
  >(null);
  const [undoMessage, setUndoMessage] = useState("");
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncNonce, setSyncNonce] = useState(0);
  const lastSyncedRef = useRef("");
  const revisionRef = useRef(0);
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const conflictEpochRef = useRef(0);
  const directSaveSerializedRef = useRef<string | null>(null);
  const persistedCatalogIdsRef = useRef(new Set<number>());
  const persistedPreferenceKeysRef = useRef(new Set<string>());
  const supabaseRef = useRef<SupabaseClient<Database> | null>(null);
  const signingOutRef = useRef(false);

  const clearAuthenticatedState = useCallback(() => {
    conflictEpochRef.current += 1;
    revisionRef.current = 0;
    lastSyncedRef.current = "";
    directSaveSerializedRef.current = null;
    persistedCatalogIdsRef.current.clear();
    persistedPreferenceKeysRef.current.clear();
    stateRef.current = emptyRemoteState;
    setState(emptyRemoteState);
    setAuthenticated(false);
    setAccountId(null);
    setSyncStatus("idle");
    setUndoChange(null);
    setUndoMessage("");
  }, []);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (dataMode === "fixture") {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      const parsed = stored ? parsePersistedState(stored) : null;
      const timer = window.setTimeout(() => {
        if (parsed) setState(parsed);
        setAuthenticated(true);
        setAccountId("fixture");
        setHydrated(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let active = true;
    let sessionInvalidated = false;
    const supabase = createBrowserClient();
    supabaseRef.current = supabase;
    const authSubscription = supabase.auth.onAuthStateChange((event) => {
      if (!active || event !== "SIGNED_OUT") return;
      sessionInvalidated = true;
      clearAuthenticatedState();
      if (requireAuth && !signingOutRef.current) redirectToSignIn();
    }).data.subscription;
    void (async () => {
      let failureStage: "auth" | "assurance" | "account" = "auth";
      try {
        const userResult = await supabase.auth.getUser();
        if (userResult.error || !userResult.data.user) {
          setAuthenticated(false);
          setAccountId(null);
          setState(emptyRemoteState);
          if (requireAuth) redirectToSignIn();
          return;
        }
        if (sessionInvalidated) return;
        failureStage = "assurance";
        const assurance = await getFreshAuthenticatorAssurance(supabase.auth);
        if (requiresMfa(assurance)) {
          setAuthenticated(false);
          setAccountId(null);
          setState(emptyRemoteState);
          if (requireAuth) redirectToMfa();
          return;
        }
        failureStage = "account";
        const loaded = await loadAccountStateDirect(
          supabase,
          userResult.data.user.id,
        );
        if (!active || sessionInvalidated) return;
        revisionRef.current = loaded.revision;
        const state = parseAccountState(loaded.state);
        persistedCatalogIdsRef.current = new Set(accountGameIds(state));
        persistedPreferenceKeysRef.current = new Set(
          accountPreferenceKeys(state),
        );
        lastSyncedRef.current = JSON.stringify(state);
        stateRef.current = state;
        setState(state);
        setAuthenticated(true);
        setAccountId(userResult.data.user.id);
        setSyncStatus("saved");
      } catch {
        if (!active) return;
        setAuthenticated(false);
        setAccountId(null);
        setState(emptyRemoteState);
        setSyncStatus("error");
        if (requireAuth && failureStage === "assurance") redirectToMfa();
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
      authSubscription.unsubscribe();
    };
  }, [clearAuthenticatedState, dataMode, requireAuth]);

  useEffect(() => {
    if (dataMode === "fixture" && hydrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }, [dataMode, hydrated, state]);

  const enqueueRemoteSave = useCallback(
    (
      nextState: AccountState,
      options: { completeOnboarding?: boolean } = {},
    ) => {
      if (dataMode !== "supabase") return Promise.resolve();
      if (!authenticated) {
        return Promise.reject(new AccountSyncError("AUTH_REQUIRED"));
      }
      const serialized = JSON.stringify(nextState);
      const queuedAtConflictEpoch = conflictEpochRef.current;
      let shouldReportError = true;
      const assertCurrentEpoch = () => {
        if (queuedAtConflictEpoch === conflictEpochRef.current) return;
        shouldReportError = false;
        throw new AccountSyncError("ACCOUNT_CONFLICT");
      };
      const operation = syncQueueRef.current
        .catch(() => undefined)
        .then(async () => {
          assertCurrentEpoch();
          if (
            !options.completeOnboarding &&
            serialized === lastSyncedRef.current
          ) {
            return;
          }
          setSyncStatus("syncing");
          const supabase = supabaseRef.current;
          if (!supabase) throw new AccountSyncError("AUTH_REQUIRED");
          const missingCatalogIds = accountGameIds(nextState).filter(
            (id) => !persistedCatalogIdsRef.current.has(id),
          );
          for (const bggId of missingCatalogIds) {
            await prepareCatalogGameForDirectSave(supabase, bggId);
            assertCurrentEpoch();
            persistedCatalogIdsRef.current.add(bggId);
          }
          const missingPreferenceKeys = accountPreferenceKeys(nextState).filter(
            (key) => !persistedPreferenceKeysRef.current.has(key),
          );
          if (missingPreferenceKeys.length > 0) {
            const prepared = await edgeApiFetch("/api/catalog/preferences", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                favoriteMechanics: nextState.profile.favoriteMechanics,
                favoriteCategories: nextState.profile.favoriteCategories,
              }),
            });
            assertCurrentEpoch();
            if (!prepared.ok) {
              throw new AccountSyncError("ACCOUNT_SAVE_FAILED");
            }
            for (const key of missingPreferenceKeys) {
              persistedPreferenceKeysRef.current.add(key);
            }
          }
          const saved = await supabase.rpc("save_account_state_v7", {
            p_expected_revision: revisionRef.current,
            p_state:
              nextState as unknown as Database["public"]["Functions"]["save_account_state_v7"]["Args"]["p_state"],
            p_locale: currentLocale(),
            p_complete_onboarding: options.completeOnboarding ?? false,
          });
          assertCurrentEpoch();
          if (saved.error?.code === "42501") {
            setAuthenticated(false);
            const assurance = await getFreshAuthenticatorAssurance(
              supabase.auth,
            );
            assertCurrentEpoch();
            if (requiresMfa(assurance)) redirectToMfa();
            throw new AccountSyncError("AUTH_REQUIRED");
          }
          if (saved.error) throw new AccountSyncError("ACCOUNT_SAVE_FAILED");
          if (saved.data === null) {
            try {
              const user = await supabase.auth.getUser();
              assertCurrentEpoch();
              if (user.error || !user.data.user)
                throw new Error("AUTH_REQUIRED");
              const latest = await loadAccountStateDirect(
                supabase,
                user.data.user.id,
              );
              assertCurrentEpoch();
              revisionRef.current = latest.revision;
              persistedCatalogIdsRef.current = new Set(
                accountGameIds(latest.state),
              );
              persistedPreferenceKeysRef.current = new Set(
                accountPreferenceKeys(latest.state),
              );
              lastSyncedRef.current = JSON.stringify(latest.state);
              stateRef.current = latest.state;
              setState(latest.state);
            } catch (error) {
              if (error instanceof AccountSyncError && !shouldReportError) {
                throw error;
              }
              conflictEpochRef.current += 1;
              throw new AccountSyncError("ACCOUNT_CONFLICT_RELOAD_FAILED");
            }
            conflictEpochRef.current += 1;
            throw new AccountSyncError("ACCOUNT_CONFLICT");
          }
          revisionRef.current = Number(saved.data);
          lastSyncedRef.current = serialized;
          setSyncStatus("saved");
        })
        .catch((error: unknown) => {
          if (shouldReportError) setSyncStatus("error");
          throw error;
        });
      syncQueueRef.current = operation.catch(() => undefined);
      return operation;
    },
    [authenticated, dataMode],
  );

  useEffect(() => {
    if (dataMode !== "supabase" || !hydrated || !authenticated) return;
    const serialized = JSON.stringify(state);
    if (serialized === directSaveSerializedRef.current) return;
    if (serialized === lastSyncedRef.current) return;

    const timer = window.setTimeout(() => {
      void enqueueRemoteSave(state).catch(() => undefined);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [authenticated, dataMode, enqueueRemoteSave, hydrated, state, syncNonce]);

  const canMutate = useCallback(() => {
    if (dataMode === "fixture") return true;
    if (!hydrated) return false;
    if (authenticated) return true;
    redirectToSignIn();
    return false;
  }, [authenticated, dataMode, hydrated]);

  const toggleStatus = useCallback(
    (gameId: number, status: GameStatus) => {
      if (!canMutate()) return;
      if (dataMode === "supabase" && authenticated)
        trackProductEvent("library_status_changed", { gameId, status });
      const current = stateRef.current;
      const result = changeLibraryStatus(
        current.library,
        gameId,
        status,
        new Date().toISOString(),
      );
      const next = { ...current, library: result.library };
      stateRef.current = next;
      setState(next);
      setUndoChange({ ...result.change, epoch: conflictEpochRef.current });
      setUndoMessage("");
    },
    [authenticated, canMutate, dataMode],
  );

  function undoLastStatus() {
    if (!undoChange || !canMutate()) return;
    const current = stateRef.current;
    const library =
      undoChange.epoch === conflictEpochRef.current
        ? undoLibraryStatus(
            current.library,
            undoChange,
            new Date().toISOString(),
          )
        : null;
    setUndoChange(null);
    if (!library) {
      setUndoMessage("This game changed again. Your latest changes were kept.");
      return;
    }
    const next = { ...current, library };
    stateRef.current = next;
    setState(next);
    setUndoMessage("Status change undone.");
  }

  const updateLibraryEntry = useCallback(
    (
      gameId: number,
      patch: Partial<Omit<LibraryEntry, "gameId" | "addedAt" | "updatedAt">>,
    ) => {
      if (!canMutate()) return;
      setState((current) => {
        const now = new Date().toISOString();
        const existing = current.library.find(
          (entry) => entry.gameId === gameId,
        );
        let safePatch = patch;
        if (patch.pinned === true && !existing?.pinned) {
          const pinned = current.library.filter((entry) => entry.pinned);
          if (pinned.length >= 6) return current;
          const nextPosition =
            Math.max(0, ...pinned.map((entry) => entry.pinPosition ?? 0)) + 1;
          safePatch = { ...patch, pinPosition: nextPosition };
        } else if (patch.pinned === false) {
          safePatch = { ...patch, pinPosition: undefined };
        }
        const next: LibraryEntry = {
          gameId,
          statuses: [],
          addedAt: now,
          ...existing,
          ...safePatch,
          updatedAt: now,
        };
        let library = existing
          ? current.library.map((entry) =>
              entry.gameId === gameId ? next : entry,
            )
          : [next, ...current.library];
        if (patch.pinned === false) {
          const positions = new Map(
            library
              .filter((entry) => entry.pinned)
              .sort(
                (left, right) =>
                  (left.pinPosition ?? 99) - (right.pinPosition ?? 99),
              )
              .map((entry, index) => [entry.gameId, index + 1]),
          );
          library = library.map((entry) =>
            entry.pinned
              ? {
                  ...entry,
                  pinPosition: positions.get(entry.gameId),
                  ...(entry.pinPosition !== positions.get(entry.gameId)
                    ? { updatedAt: now }
                    : {}),
                }
              : entry,
          );
        }
        return {
          ...current,
          library,
        };
      });
    },
    [canMutate],
  );

  const savePin = useCallback(
    async (gameId: number, pinned: boolean) => {
      if (!canMutate()) throw new AccountSyncError("AUTH_REQUIRED");
      const current = stateRef.current;
      const existing = current.library.find((entry) => entry.gameId === gameId);
      if (!existing) throw new Error("Save this game to your library first.");
      if (Boolean(existing.pinned) === pinned) return;
      const pins = current.library.filter((entry) => entry.pinned);
      if (pinned && pins.length >= 6)
        throw new Error("You can pin up to six games.");
      const now = new Date().toISOString();
      const nextState = {
        ...current,
        library: current.library.map((entry) =>
          entry.gameId === gameId
            ? {
                ...entry,
                pinned,
                pinPosition: pinned
                  ? Math.max(0, ...pins.map((pin) => pin.pinPosition ?? 0)) + 1
                  : undefined,
                updatedAt: now,
              }
            : entry,
        ),
      };
      const positions = new Map(
        nextState.library
          .filter((entry) => entry.pinned)
          .sort((a, b) => (a.pinPosition ?? 99) - (b.pinPosition ?? 99))
          .map((entry, index) => [entry.gameId, index + 1]),
      );
      nextState.library = nextState.library.map((entry) =>
        entry.pinned
          ? {
              ...entry,
              pinPosition: positions.get(entry.gameId),
              updatedAt:
                entry.pinPosition !== positions.get(entry.gameId)
                  ? now
                  : entry.updatedAt,
            }
          : entry,
      );
      // Persist through the existing revision-checked queue before publishing the pin.
      const epoch = conflictEpochRef.current;
      if (dataMode === "fixture")
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      else await enqueueRemoteSave(nextState);
      if (epoch !== conflictEpochRef.current)
        throw new AccountSyncError("ACCOUNT_CONFLICT");
      const latest = stateRef.current;
      const savedEntries = new Map(
        nextState.library.map((entry) => [entry.gameId, entry]),
      );
      const next = {
        ...latest,
        library: latest.library.map((entry) =>
          savedEntries.has(entry.gameId)
            ? {
                ...entry,
                pinned: savedEntries.get(entry.gameId)!.pinned,
                pinPosition: savedEntries.get(entry.gameId)!.pinPosition,
                updatedAt: savedEntries.get(entry.gameId)!.updatedAt,
              }
            : entry,
        ),
      };
      stateRef.current = next;
      setState(next);
    },
    [canMutate, dataMode, enqueueRemoteSave],
  );

  const setPinPosition = useCallback(
    (gameId: number, position: number) => {
      if (!canMutate()) return;
      setState((current) => {
        const now = new Date().toISOString();
        const pinned = current.library
          .filter((entry) => entry.pinned)
          .sort(
            (left, right) =>
              (left.pinPosition ?? 99) - (right.pinPosition ?? 99),
          );
        const moving = pinned.find((entry) => entry.gameId === gameId);
        if (!moving) return current;
        const reordered = pinned.filter((entry) => entry.gameId !== gameId);
        const target = Math.min(
          Math.max(Math.trunc(position) - 1, 0),
          reordered.length,
        );
        reordered.splice(target, 0, moving);
        const positions = new Map(
          reordered.map((entry, index) => [entry.gameId, index + 1]),
        );
        return {
          ...current,
          library: current.library.map((entry) =>
            entry.pinned
              ? {
                  ...entry,
                  pinPosition: positions.get(entry.gameId),
                  ...(entry.pinPosition !== positions.get(entry.gameId)
                    ? { updatedAt: now }
                    : {}),
                }
              : entry,
          ),
        };
      });
    },
    [canMutate],
  );

  const addPlay = useCallback(
    async (input: Omit<DemoPlay, "id">) => {
      const play: DemoPlay = { ...input, id: globalThis.crypto.randomUUID() };
      if (!canMutate()) throw new Error("AUTH_REQUIRED");
      const current = stateRef.current;
      const now = new Date().toISOString();
      const existing = current.library.find(
        (entry) => entry.gameId === input.gameId,
      );
      const library = existing
        ? current.library.map((entry) =>
            entry.gameId === input.gameId && !entry.statuses.includes("played")
              ? {
                  ...entry,
                  statuses: [...entry.statuses, "played" as GameStatus],
                  updatedAt: now,
                }
              : entry,
          )
        : [
            {
              gameId: input.gameId,
              statuses: ["played" as const],
              addedAt: now,
              updatedAt: now,
            },
            ...current.library,
          ];
      const nextState: AccountState = {
        ...current,
        library,
        plays: [play, ...current.plays],
      };
      const serialized = JSON.stringify(nextState);
      directSaveSerializedRef.current = serialized;
      stateRef.current = nextState;
      setState(nextState);
      if (dataMode === "supabase") {
        try {
          await enqueueRemoteSave(nextState);
        } catch (error) {
          if (
            !isResolvedAccountConflict(error) &&
            stateRef.current === nextState
          ) {
            stateRef.current = current;
            setState(current);
          }
          throw error;
        } finally {
          if (directSaveSerializedRef.current === serialized) {
            directSaveSerializedRef.current = null;
          }
        }
        if (authenticated) {
          trackProductEvent("play_logged", { gameId: input.gameId });
        }
      } else {
        directSaveSerializedRef.current = null;
      }
      return play;
    },
    [authenticated, canMutate, dataMode, enqueueRemoteSave],
  );

  const deletePlay = useCallback(
    (playId: string) => {
      if (!canMutate()) return;
      setState((current) => ({
        ...current,
        plays: current.plays.filter((play) => play.id !== playId),
      }));
    },
    [canMutate],
  );

  const updatePlay = useCallback(
    async (playId: string, patch: Partial<Omit<DemoPlay, "id">>) => {
      if (!canMutate()) throw new AccountSyncError("AUTH_REQUIRED");
      const current = stateRef.current;
      const existing = current.plays.find((play) => play.id === playId);
      if (!existing) throw new Error("PLAY_NOT_FOUND");
      const updatedPlay = { ...existing, ...patch };
      const nextState: AccountState = {
        ...current,
        plays: current.plays.map((play) =>
          play.id === playId ? updatedPlay : play,
        ),
      };
      const serialized = JSON.stringify(nextState);
      directSaveSerializedRef.current = serialized;
      stateRef.current = nextState;
      setState(nextState);
      if (dataMode === "supabase") {
        try {
          await enqueueRemoteSave(nextState);
        } catch (error) {
          if (
            !isResolvedAccountConflict(error) &&
            stateRef.current === nextState
          ) {
            stateRef.current = current;
            setState(current);
          }
          throw error;
        } finally {
          if (directSaveSerializedRef.current === serialized) {
            directSaveSerializedRef.current = null;
          }
        }
      } else {
        directSaveSerializedRef.current = null;
      }
      return updatedPlay;
    },
    [canMutate, dataMode, enqueueRemoteSave],
  );

  const updateProfile = useCallback(
    (patch: Partial<DemoProfile>) => {
      if (!canMutate()) return;
      setState((current) => ({
        ...current,
        profile: { ...current.profile, ...patch },
      }));
    },
    [canMutate],
  );

  // Resolve only after this exact snapshot is persisted, not after another sync.
  const saveProfile = useCallback(
    async (patch: Partial<DemoProfile>) => {
      if (!canMutate()) throw new AccountSyncError("AUTH_REQUIRED");
      const nextState = {
        ...stateRef.current,
        profile: { ...stateRef.current.profile, ...patch },
      };
      const serialized = JSON.stringify(nextState);
      directSaveSerializedRef.current = serialized;
      stateRef.current = nextState;
      setState(nextState);
      try {
        if (dataMode === "fixture")
          window.localStorage.setItem(STORAGE_KEY, serialized);
        else await enqueueRemoteSave(nextState);
      } finally {
        if (directSaveSerializedRef.current === serialized)
          directSaveSerializedRef.current = null;
      }
    },
    [canMutate, dataMode, enqueueRemoteSave],
  );

  const completeOnboarding = useCallback(
    async (
      profile: DemoProfile,
      favoriteGameIds: number[],
      ownedGameIds: number[],
    ) => {
      if (!canMutate()) return false;
      const favoriteIds = [...new Set(favoriteGameIds)];
      const favoriteSet = new Set(favoriteIds);
      const ownedIds = [...new Set(ownedGameIds)];
      const ownedSet = new Set(ownedIds);
      const current = stateRef.current;
      const now = new Date().toISOString();
      const library = current.library.map((entry) => {
        const statuses: GameStatus[] = entry.statuses.filter(
          (status) => status !== "favorite" && status !== "owned",
        );
        if (favoriteSet.has(entry.gameId)) statuses.push("favorite");
        if (ownedSet.has(entry.gameId)) statuses.push("owned");
        return { ...entry, statuses, updatedAt: now };
      });
      const existingIds = new Set(library.map((entry) => entry.gameId));
      for (const gameId of new Set([...favoriteIds, ...ownedIds])) {
        if (!existingIds.has(gameId)) {
          const statuses: GameStatus[] = [];
          if (favoriteSet.has(gameId)) statuses.push("favorite");
          if (ownedSet.has(gameId)) statuses.push("owned");
          library.unshift({
            gameId,
            statuses,
            addedAt: now,
            updatedAt: now,
          });
        }
      }
      const nextState: AccountState = { ...current, profile, library };
      const serialized = JSON.stringify(nextState);
      directSaveSerializedRef.current = serialized;
      stateRef.current = nextState;
      setState(nextState);

      if (dataMode === "fixture") {
        directSaveSerializedRef.current = null;
        return true;
      }
      try {
        await enqueueRemoteSave(nextState, { completeOnboarding: true });
        return true;
      } catch {
        return false;
      } finally {
        if (directSaveSerializedRef.current === serialized) {
          directSaveSerializedRef.current = null;
        }
      }
    },
    [canMutate, dataMode, enqueueRemoteSave],
  );

  const hideRecommendation = useCallback(
    (gameId: number) => {
      if (!canMutate()) return;
      setState((current) => ({
        ...current,
        hiddenRecommendations: current.hiddenRecommendations.includes(gameId)
          ? current.hiddenRecommendations
          : [...current.hiddenRecommendations, gameId],
      }));
    },
    [canMutate],
  );

  const restoreRecommendation = useCallback(
    (gameId: number) => {
      if (!canMutate()) return;
      setState((current) => ({
        ...current,
        hiddenRecommendations: current.hiddenRecommendations.filter(
          (id) => id !== gameId,
        ),
      }));
    },
    [canMutate],
  );

  const retrySync = useCallback(() => {
    setSyncNonce((current) => current + 1);
  }, []);

  const resetDemo = useCallback(() => {
    if (dataMode !== "fixture") return;
    window.localStorage.removeItem(STORAGE_KEY);
    setState(defaultState);
  }, [dataMode]);

  const signOut = useCallback(async () => {
    if (dataMode === "fixture") {
      resetDemo();
      return;
    }

    signingOutRef.current = true;
    setSigningOut(true);
    clearAuthenticatedState();
    const supabase = supabaseRef.current ?? createBrowserClient();
    const result = await supabase.auth.signOut({ scope: "local" });
    if (result.error) throw result.error;
  }, [clearAuthenticatedState, dataMode, resetDemo]);

  const value = useMemo<DemoStore>(
    () => ({
      ...state,
      dataMode,
      accountId,
      authenticated,
      signingOut,
      hydrated,
      syncStatus,
      toggleStatus,
      updateLibraryEntry,
      savePin,
      setPinPosition,
      addPlay,
      updatePlay,
      deletePlay,
      updateProfile,
      saveProfile,
      completeOnboarding,
      hideRecommendation,
      restoreRecommendation,
      retrySync,
      resetDemo,
      signOut,
    }),
    [
      addPlay,
      accountId,
      authenticated,
      signingOut,
      completeOnboarding,
      dataMode,
      deletePlay,
      hideRecommendation,
      hydrated,
      resetDemo,
      signOut,
      restoreRecommendation,
      retrySync,
      state,
      syncStatus,
      toggleStatus,
      savePin,
      setPinPosition,
      updateLibraryEntry,
      updatePlay,
      updateProfile,
      saveProfile,
    ],
  );

  const hideProtectedChildren =
    dataMode === "supabase" && requireAuth && hydrated && !authenticated;

  return (
    <DemoStoreContext.Provider value={value}>
      {hideProtectedChildren ? null : children}
      {!hideProtectedChildren &&
        authenticated &&
        (undoChange || undoMessage) && (
          <aside
            role="status"
            aria-label="Library change"
            className="border-line bg-surface text-ink fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] left-4 z-40 flex flex-wrap items-center gap-3 rounded-2xl border p-3 shadow-lg sm:left-auto sm:max-w-md lg:bottom-5"
          >
            <span className="text-sm font-bold">
              {undoChange ? "Game status changed" : undoMessage}
            </span>
            {undoChange && (
              <button
                type="button"
                onClick={undoLastStatus}
                className="text-brand min-h-11 px-3 font-bold underline"
              >
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setUndoChange(null);
                setUndoMessage("");
              }}
              className="text-muted min-h-11 px-3 text-sm"
              aria-label="Dismiss status message"
            >
              Dismiss
            </button>
          </aside>
        )}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStore {
  const value = useContext(DemoStoreContext);
  if (!value) throw new Error("useDemoStore must be used inside DemoProvider.");
  return value;
}
