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

import { parseAccountState, type AccountState } from "@/modules/account/state";
import { trackProductEvent } from "@/lib/product-events.client";

import { INITIAL_LIBRARY, INITIAL_PLAYS, INITIAL_PROFILE } from "./data";
import type { DemoPlay, DemoProfile, GameStatus, LibraryEntry } from "./types";

export type DataMode = "fixture" | "supabase";
export type SyncStatus = "idle" | "syncing" | "saved" | "error";

interface DemoStore extends AccountState {
  dataMode: DataMode;
  accountId: string | null;
  accountIssue: "deletion-pending" | "not-ready" | null;
  authenticated: boolean;
  hydrated: boolean;
  syncStatus: SyncStatus;
  toggleStatus: (gameId: number, status: GameStatus) => void;
  updateLibraryEntry: (
    gameId: number,
    patch: Partial<Omit<LibraryEntry, "gameId" | "addedAt" | "updatedAt">>,
  ) => void;
  setPinPosition: (gameId: number, position: number) => void;
  addPlay: (play: Omit<DemoPlay, "id">) => Promise<DemoPlay>;
  updatePlay: (
    playId: string,
    patch: Partial<Omit<DemoPlay, "id">>,
  ) => Promise<DemoPlay>;
  deletePlay: (playId: string) => void;
  updateProfile: (patch: Partial<DemoProfile>) => void;
  completeOnboarding: (
    profile: DemoProfile,
    favoriteGameIds: number[],
    ownedGameIds: number[],
  ) => Promise<boolean>;
  hideRecommendation: (gameId: number) => void;
  restoreRecommendation: (gameId: number) => void;
  retrySync: () => void;
  resetDemo: () => void;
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
    openToInvites: false,
    visibility: "private",
    showArea: false,
    showInterests: false,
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

export function DemoProvider({
  children,
  dataMode = "fixture",
}: {
  children: ReactNode;
  dataMode?: DataMode;
}) {
  const [state, setState] = useState<AccountState>(
    dataMode === "fixture" ? defaultState : emptyRemoteState,
  );
  const stateRef = useRef(state);
  const [hydrated, setHydrated] = useState(false);
  const [authenticated, setAuthenticated] = useState(dataMode === "fixture");
  const [accountId, setAccountId] = useState<string | null>(
    dataMode === "fixture" ? "fixture" : null,
  );
  const [accountIssue, setAccountIssue] = useState<
    "deletion-pending" | "not-ready" | null
  >(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncNonce, setSyncNonce] = useState(0);
  const lastSyncedRef = useRef("");
  const revisionRef = useRef(0);
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const conflictEpochRef = useRef(0);
  const directSaveSerializedRef = useRef<string | null>(null);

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
        setHydrated(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    const controller = new AbortController();
    void fetch("/api/me/state", {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          setAuthenticated(false);
          setAccountId(null);
          setAccountIssue(null);
          setState(emptyRemoteState);
          return;
        }
        if (response.status === 409) {
          const payload = (await response.json()) as {
            userId?: string;
            error?: { code?: string };
          };
          setAuthenticated(true);
          setAccountId(payload.userId ?? null);
          setAccountIssue(
            payload.error?.code === "ACCOUNT_DELETION_PENDING"
              ? "deletion-pending"
              : "not-ready",
          );
          setState(emptyRemoteState);
          return;
        }
        if (!response.ok) throw new Error("Account data is unavailable.");
        const payload = (await response.json()) as {
          data: unknown;
          revision: number;
          userId?: string;
        };
        const loaded = parseAccountState(payload.data);
        revisionRef.current = payload.revision;
        lastSyncedRef.current = JSON.stringify(loaded);
        stateRef.current = loaded;
        setState(loaded);
        setAuthenticated(true);
        setAccountId(payload.userId ?? null);
        setAccountIssue(null);
        setSyncStatus("saved");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setSyncStatus("error");
      })
      .finally(() => {
        if (!controller.signal.aborted) setHydrated(true);
      });
    return () => controller.abort();
  }, [dataMode]);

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
      const operation = syncQueueRef.current
        .catch(() => undefined)
        .then(async () => {
          if (queuedAtConflictEpoch !== conflictEpochRef.current) {
            throw new AccountSyncError("ACCOUNT_CONFLICT");
          }
          if (
            !options.completeOnboarding &&
            serialized === lastSyncedRef.current
          ) {
            return;
          }
          setSyncStatus("syncing");
          const response = await fetch("/api/me/state", {
            method: "PUT",
            headers: {
              accept: "application/json",
              "content-type": "application/json",
              "if-match": String(revisionRef.current),
              "x-meeplemate-locale": currentLocale(),
              ...(options.completeOnboarding
                ? { "x-meeplemate-onboarding-complete": "true" }
                : {}),
            },
            body: serialized,
          });
          if (response.status === 401) {
            setAuthenticated(false);
            throw new AccountSyncError("AUTH_REQUIRED");
          }
          if (response.status === 409) {
            try {
              const latestResponse = await fetch("/api/me/state", {
                headers: { accept: "application/json" },
                cache: "no-store",
              });
              if (!latestResponse.ok) {
                throw new Error("ACCOUNT_CONFLICT_RELOAD_FAILED");
              }
              const latestPayload = (await latestResponse.json()) as {
                data: unknown;
                revision: number;
              };
              const latest = parseAccountState(latestPayload.data);
              revisionRef.current = latestPayload.revision;
              lastSyncedRef.current = JSON.stringify(latest);
              stateRef.current = latest;
              setState(latest);
            } catch {
              conflictEpochRef.current += 1;
              throw new AccountSyncError("ACCOUNT_CONFLICT_RELOAD_FAILED");
            }
            conflictEpochRef.current += 1;
            throw new AccountSyncError("ACCOUNT_CONFLICT");
          }
          if (!response.ok) {
            throw new AccountSyncError("ACCOUNT_SAVE_FAILED");
          }
          const result = (await response.json()) as { revision: number };
          revisionRef.current = result.revision;
          lastSyncedRef.current = serialized;
          setSyncStatus("saved");
        })
        .catch((error: unknown) => {
          setSyncStatus("error");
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
      if (dataMode === "supabase" && authenticated) {
        trackProductEvent("library_status_changed", { gameId, status });
      }
      setState((current) => {
        const now = new Date().toISOString();
        const existing = current.library.find(
          (entry) => entry.gameId === gameId,
        );
        if (!existing) {
          return {
            ...current,
            library: [
              { gameId, statuses: [status], addedAt: now, updatedAt: now },
              ...current.library,
            ],
          };
        }

        const hasStatus = existing.statuses.includes(status);
        const statuses = hasStatus
          ? existing.statuses.filter((item) => item !== status)
          : [...existing.statuses, status];
        const library = current.library
          .map((entry) =>
            entry.gameId === gameId
              ? { ...entry, statuses, updatedAt: now }
              : entry,
          )
          .filter(
            (entry) =>
              entry.statuses.length > 0 ||
              entry.note ||
              entry.personalRating ||
              entry.pinned,
          );
        return { ...current, library };
      });
    },
    [authenticated, canMutate, dataMode],
  );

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
        const statuses = [...entry.statuses];
        if (favoriteSet.has(entry.gameId) && !statuses.includes("favorite")) {
          statuses.push("favorite");
        }
        if (ownedSet.has(entry.gameId) && !statuses.includes("owned")) {
          statuses.push("owned");
        }
        return statuses.length === entry.statuses.length
          ? entry
          : { ...entry, statuses };
      });
      const existingIds = new Set(library.map((entry) => entry.gameId));
      for (const gameId of [...new Set([...favoriteIds, ...ownedIds])]) {
        if (!existingIds.has(gameId)) {
          library.unshift({
            gameId,
            statuses: [
              ...(favoriteSet.has(gameId) ? (["favorite"] as const) : []),
              ...(ownedSet.has(gameId) ? (["owned"] as const) : []),
            ],
            addedAt: now,
            updatedAt: now,
          });
          existingIds.add(gameId);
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

  const value = useMemo<DemoStore>(
    () => ({
      ...state,
      dataMode,
      accountId,
      accountIssue,
      authenticated,
      hydrated,
      syncStatus,
      toggleStatus,
      updateLibraryEntry,
      setPinPosition,
      addPlay,
      updatePlay,
      deletePlay,
      updateProfile,
      completeOnboarding,
      hideRecommendation,
      restoreRecommendation,
      retrySync,
      resetDemo,
    }),
    [
      addPlay,
      accountId,
      accountIssue,
      authenticated,
      completeOnboarding,
      dataMode,
      deletePlay,
      hideRecommendation,
      hydrated,
      resetDemo,
      restoreRecommendation,
      retrySync,
      state,
      syncStatus,
      toggleStatus,
      setPinPosition,
      updateLibraryEntry,
      updatePlay,
      updateProfile,
    ],
  );

  return (
    <DemoStoreContext.Provider value={value}>
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStore {
  const value = useContext(DemoStoreContext);
  if (!value) throw new Error("useDemoStore must be used inside DemoProvider.");
  return value;
}
