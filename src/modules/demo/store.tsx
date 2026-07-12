"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  INITIAL_LIBRARY,
  INITIAL_PLAYS,
  INITIAL_PROFILE,
} from "./data";
import type {
  DemoPlay,
  DemoProfile,
  GameStatus,
  LibraryEntry,
} from "./types";

interface PersistedDemoState {
  library: LibraryEntry[];
  plays: DemoPlay[];
  profile: DemoProfile;
  hiddenRecommendations: number[];
}

interface DemoStore extends PersistedDemoState {
  hydrated: boolean;
  toggleStatus: (gameId: number, status: GameStatus) => void;
  updateLibraryEntry: (
    gameId: number,
    patch: Partial<Omit<LibraryEntry, "gameId" | "addedAt">>,
  ) => void;
  addPlay: (play: Omit<DemoPlay, "id">) => DemoPlay;
  deletePlay: (playId: string) => void;
  updateProfile: (patch: Partial<DemoProfile>) => void;
  hideRecommendation: (gameId: number) => void;
  restoreRecommendation: (gameId: number) => void;
  resetDemo: () => void;
}

const STORAGE_KEY = "meeplemate-demo-v1";
const defaultState: PersistedDemoState = {
  library: INITIAL_LIBRARY,
  plays: INITIAL_PLAYS,
  profile: INITIAL_PROFILE,
  hiddenRecommendations: [],
};

const DemoStoreContext = createContext<DemoStore | null>(null);

function parsePersistedState(value: string): PersistedDemoState | null {
  try {
    const parsed = JSON.parse(value) as Partial<PersistedDemoState>;
    if (
      !Array.isArray(parsed.library) ||
      !Array.isArray(parsed.plays) ||
      !parsed.profile ||
      !Array.isArray(parsed.hiddenRecommendations)
    ) {
      return null;
    }
    return parsed as PersistedDemoState;
  } catch {
    return null;
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedDemoState>(defaultState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? parsePersistedState(stored) : null;
    const timer = window.setTimeout(() => {
      if (parsed) setState(parsed);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (hydrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }, [hydrated, state]);

  const toggleStatus = useCallback((gameId: number, status: GameStatus) => {
    setState((current) => {
      const existing = current.library.find((entry) => entry.gameId === gameId);
      if (!existing) {
        return {
          ...current,
          library: [
            {
              gameId,
              statuses: [status],
              addedAt: new Date().toISOString(),
            },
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
          entry.gameId === gameId ? { ...entry, statuses } : entry,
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
  }, []);

  const updateLibraryEntry = useCallback(
    (
      gameId: number,
      patch: Partial<Omit<LibraryEntry, "gameId" | "addedAt">>,
    ) => {
      setState((current) => {
        const existing = current.library.find((entry) => entry.gameId === gameId);
        const next: LibraryEntry = {
          gameId,
          statuses: [],
          addedAt: new Date().toISOString(),
          ...existing,
          ...patch,
        };
        return {
          ...current,
          library: existing
            ? current.library.map((entry) =>
                entry.gameId === gameId ? next : entry,
              )
            : [next, ...current.library],
        };
      });
    },
    [],
  );

  const addPlay = useCallback((input: Omit<DemoPlay, "id">) => {
    const play: DemoPlay = {
      ...input,
      id: globalThis.crypto?.randomUUID?.() ?? `play-${Date.now()}`,
    };
    setState((current) => {
      const existing = current.library.find(
        (entry) => entry.gameId === input.gameId,
      );
      const library = existing
        ? current.library.map((entry) =>
          entry.gameId === input.gameId &&
            !entry.statuses.includes("played")
              ? {
                  ...entry,
                  statuses: [...entry.statuses, "played" as GameStatus],
                }
              : entry,
          )
        : [
            {
              gameId: input.gameId,
              statuses: ["played" as const],
              addedAt: new Date().toISOString(),
            },
            ...current.library,
          ];
      return { ...current, library, plays: [play, ...current.plays] };
    });
    return play;
  }, []);

  const deletePlay = useCallback((playId: string) => {
    setState((current) => ({
      ...current,
      plays: current.plays.filter((play) => play.id !== playId),
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<DemoProfile>) => {
    setState((current) => ({
      ...current,
      profile: { ...current.profile, ...patch },
    }));
  }, []);

  const hideRecommendation = useCallback((gameId: number) => {
    setState((current) => ({
      ...current,
      hiddenRecommendations: current.hiddenRecommendations.includes(gameId)
        ? current.hiddenRecommendations
        : [...current.hiddenRecommendations, gameId],
    }));
  }, []);

  const restoreRecommendation = useCallback((gameId: number) => {
    setState((current) => ({
      ...current,
      hiddenRecommendations: current.hiddenRecommendations.filter(
        (id) => id !== gameId,
      ),
    }));
  }, []);

  const resetDemo = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(defaultState);
  }, []);

  const value = useMemo<DemoStore>(
    () => ({
      ...state,
      hydrated,
      toggleStatus,
      updateLibraryEntry,
      addPlay,
      deletePlay,
      updateProfile,
      hideRecommendation,
      restoreRecommendation,
      resetDemo,
    }),
    [
      addPlay,
      deletePlay,
      hideRecommendation,
      hydrated,
      resetDemo,
      restoreRecommendation,
      state,
      toggleStatus,
      updateLibraryEntry,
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
  if (!value) {
    throw new Error("useDemoStore must be used inside DemoProvider.");
  }
  return value;
}
