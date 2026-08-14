"use client";

import { Check, LoaderCircle, Search, Sparkles, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { MotionPressable, MotionStagger } from "@/components/motion-reveal";
import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import type {
  CatalogDiscoveryItem,
  CatalogDiscoveryResult,
} from "@/modules/catalog/discovery-contract";
import type { CatalogGamePreview } from "@/modules/catalog/dto";
import {
  rankGamesForPreferences,
  scorePreferenceMatch,
} from "@/modules/catalog/preference-match";
import type { DemoProfile } from "@/modules/demo/types";

type LoadState = "loading" | "success" | "error";
type LoadMoreState = "idle" | "loading" | "error";
type SearchPage = {
  requestCursor: string | null;
  payload: CatalogDiscoveryResult;
};

const PAGE_SIZE = 18;
const POPULAR_CANDIDATE_LIMIT = 120;
const MAX_EMPTY_COVER_PAGES_PER_LOAD = 4;
const HYDRATION_REFRESH_DELAYS_MS = [2_500, 5_000, 9_000] as const;

export function OnboardingGamePicker({
  locale,
  profile,
  selectedGames,
  onToggle,
  onClearSelection,
  minimum = 0,
  maximum,
  selectionLabel = "game",
}: {
  locale: Locale;
  profile: DemoProfile;
  selectedGames: number[];
  onToggle: (gameId: number) => void;
  onClearSelection?: () => void;
  minimum?: number;
  maximum?: number;
  selectionLabel?: string;
}) {
  const m = getMessages(locale);
  const [catalog, setCatalog] = useState<CatalogGamePreview[]>([]);
  const [searchPages, setSearchPages] = useState<SearchPage[]>([]);
  const [query, setQuery] = useState("");
  const [catalogState, setCatalogState] = useState<LoadState>("loading");
  const [searchState, setSearchState] = useState<LoadState>("success");
  const [loadMoreState, setLoadMoreState] = useState<LoadMoreState>("idle");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [catalogRefresh, setCatalogRefresh] = useState(0);
  const [catalogExpanding, setCatalogExpanding] = useState(false);
  const deferredQuery = useDeferredValue(query.trim());
  const activeQueryRef = useRef(deferredQuery);

  useEffect(() => {
    activeQueryRef.current = deferredQuery;
  }, [deferredQuery]);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/catalog/browse", {
      signal: controller.signal,
      headers: { accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("catalog browse failed");
        return (await response.json()) as {
          data: { games: CatalogGamePreview[]; expanding?: boolean };
        };
      })
      .then((payload) => {
        setCatalog(payload.data.games);
        setCatalogExpanding(
          Boolean(payload.data.expanding) && catalogRefresh < 2,
        );
        setCatalogState("success");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setCatalogState("error");
      });
    return () => controller.abort();
  }, [catalogRefresh]);

  useEffect(() => {
    if (!catalogExpanding) return;
    const timer = window.setTimeout(() => {
      setCatalogExpanding(false);
      setCatalogRefresh((current) => current + 1);
    }, 7_000);
    return () => window.clearTimeout(timer);
  }, [catalogExpanding]);

  useEffect(() => {
    if (deferredQuery.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchSearchPage(deferredQuery, null, controller.signal)
        .then((payload) => {
          if (controller.signal.aborted) return;
          setSearchPages([{ requestCursor: null, payload }]);
          setSearchState("success");
          setLoadMoreState("idle");
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError")
            return;
          setSearchState("error");
        });
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [deferredQuery]);

  const pendingHydrationPages = useMemo(
    () =>
      searchPages
        .filter(
          (page) =>
            page.payload.detailHydration?.status === "scheduled" &&
            page.payload.items.some((item) => !item.detailAvailable),
        )
        .map((page) => ({
          requestCursor: page.requestCursor,
          pendingIds: page.payload.items
            .filter((item) => !item.detailAvailable)
            .map((item) => item.bggId),
        })),
    [searchPages],
  );
  const pendingHydrationKey = pendingHydrationPages
    .map(
      (page) => `${page.requestCursor ?? "first"}:${page.pendingIds.join(",")}`,
    )
    .join("|");

  useEffect(() => {
    if (deferredQuery.length < 2 || !pendingHydrationKey) return;

    const controller = new AbortController();
    const timers = new Set<number>();

    for (const page of pendingHydrationPages) {
      const refresh = async (attempt: number) => {
        try {
          const payload = await fetchSearchPage(
            deferredQuery,
            page.requestCursor,
            controller.signal,
          );
          if (controller.signal.aborted) return;
          setSearchPages((current) => {
            const currentPage = current.find(
              (candidate) => candidate.requestCursor === page.requestCursor,
            );
            const previousById = new Map(
              currentPage?.payload.items.map((item) => [item.bggId, item]),
            );
            const hydrationImproved = payload.items.some(
              (item) =>
                item.detailAvailable &&
                previousById.get(item.bggId)?.detailAvailable === false,
            );
            if (!hydrationImproved) return current;
            return current.map((candidate) =>
              candidate.requestCursor === page.requestCursor
                ? { ...candidate, payload }
                : candidate,
            );
          });
        } catch (error) {
          if (isAbortError(error)) return;
        }

        const delay = HYDRATION_REFRESH_DELAYS_MS[attempt + 1];
        if (delay !== undefined) {
          const timer = window.setTimeout(
            () => void refresh(attempt + 1),
            delay,
          );
          timers.add(timer);
        }
      };

      const timer = window.setTimeout(
        () => void refresh(0),
        HYDRATION_REFRESH_DELAYS_MS[0],
      );
      timers.add(timer);
    }

    return () => {
      controller.abort();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [deferredQuery, pendingHydrationKey, pendingHydrationPages]);

  const rankedCatalog = useMemo(() => {
    const coverReady = catalog.filter(
      (game) =>
        game.type === "boardgame" && (game.imageUrl || game.thumbnailUrl),
    );
    return rankGamesForPreferences(
      coverReady.length > 0
        ? coverReady.slice(0, POPULAR_CANDIDATE_LIMIT)
        : catalog.slice(0, POPULAR_CANDIDATE_LIMIT),
      profile,
    );
  }, [catalog, profile]);
  // Search results already arrive in title-relevance order. Preserve that
  // order so text relevance is never replaced by play-style or cover ranking.
  const searchResults = useMemo(
    () =>
      mergeUniqueSearchItems(
        [],
        searchPages.flatMap((page) => page.payload.items),
      ).filter(hasCoverImage),
    [searchPages],
  );
  const searchMatches = useMemo(
    () => searchResults.map((game) => scorePreferenceMatch(game, profile)),
    [profile, searchResults],
  );
  const searching = query.trim().length >= 2;
  const matches = searching ? searchMatches : rankedCatalog;
  const activeState = searching ? searchState : catalogState;
  const visibleMatches = searching ? matches : matches.slice(0, visibleCount);
  const latestSearchPage = searchPages.at(-1)?.payload;
  const canLoadMore = searching
    ? Boolean(latestSearchPage?.pageInfo.hasNextPage)
    : visibleCount < matches.length;

  async function loadMore() {
    if (!searching) {
      setVisibleCount((current) => current + PAGE_SIZE);
      return;
    }

    let cursor = latestSearchPage?.pageInfo.nextCursor;
    const activeQuery = query.trim();
    if (!cursor || loadMoreState === "loading") return;
    setLoadMoreState("loading");
    try {
      const pages: SearchPage[] = [];
      for (
        let pageNumber = 0;
        cursor && pageNumber < MAX_EMPTY_COVER_PAGES_PER_LOAD;
        pageNumber += 1
      ) {
        const requestCursor = cursor;
        const payload = await fetchSearchPage(activeQuery, requestCursor);
        if (activeQueryRef.current !== activeQuery) return;
        pages.push({ requestCursor, payload });
        cursor = payload.pageInfo.nextCursor;
        if (payload.items.some(hasCoverImage)) break;
      }
      setSearchPages((current) => {
        const knownCursors = new Set(
          current.map((page) => page.requestCursor ?? "first"),
        );
        return [
          ...current,
          ...pages.filter(
            (page) => !knownCursors.has(page.requestCursor ?? "first"),
          ),
        ];
      });
      setLoadMoreState("idle");
    } catch {
      if (activeQueryRef.current === activeQuery) setLoadMoreState("error");
    }
  }

  return (
    <div className="mt-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-muted text-sm font-bold" aria-live="polite">
            {selectedGames.length} {selectionLabel}
            {selectedGames.length === 1 ? "" : "s"} selected
          </p>
          <p className="text-brand mt-1 flex items-center gap-1.5 text-xs font-black tracking-[0.08em] uppercase">
            <Sparkles aria-hidden="true" className="size-3.5" />
            {searching
              ? "Best title matches first"
              : "Popular picks matched to your preferences"}
          </p>
        </div>
        {(selectedGames.length > 0 || minimum > 0) && (
          <p className="bg-brand-soft text-brand-ink rounded-full px-3 py-1.5 text-xs font-bold">
            {minimum > 0 ? `Choose ${minimum}` : "Optional"}
            {maximum ? `–${maximum}` : ""} · {selectedGames.length} ready
          </p>
        )}
      </div>

      <label className="mt-4 block">
        <span className="sr-only">Search BoardGameGeek by game title</span>
        <span className="relative block">
          <Search
            aria-hidden="true"
            className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              const nextQuery = event.target.value;
              setQuery(nextQuery);
              setVisibleCount(PAGE_SIZE);
              setLoadMoreState("idle");
              if (nextQuery.trim().length >= 2) {
                setSearchPages([]);
                setSearchState("loading");
              } else {
                setSearchPages([]);
                setSearchState("success");
              }
            }}
            placeholder="Search any game by title"
            className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 w-full rounded-xl border pr-12 pl-11 outline-none focus:ring-3 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSearchPages([]);
                setSearchState("success");
                setLoadMoreState("idle");
              }}
              className="text-muted hover:bg-surface-strong focus-visible:outline-brand absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-lg focus-visible:outline-3"
              aria-label={m.common.actions.clear}
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </span>
      </label>

      {activeState === "loading" && (
        <div
          role="status"
          className="text-muted mt-6 flex items-center justify-center gap-2 rounded-2xl py-10 font-bold"
        >
          <LoaderCircle
            aria-hidden="true"
            className="size-5 animate-spin motion-reduce:animate-none"
          />
          Loading
        </div>
      )}

      {catalogState === "error" && !searching && (
        <div className="border-warning-strong/30 bg-warning-soft text-warning-ink mt-5 rounded-2xl border p-4 text-sm leading-6">
          The suggested shelf is temporarily unavailable. You can still search
          BoardGameGeek by title above.
        </div>
      )}

      {searchState === "error" && searching && (
        <div className="border-warning-strong/30 bg-warning-soft text-warning-ink mt-5 rounded-2xl border p-4 text-sm leading-6">
          We could not search BoardGameGeek just now. Check the title and try
          again.
        </div>
      )}

      {activeState !== "loading" && visibleMatches.length > 0 && (
        <MotionStagger className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visibleMatches.map(({ game, reasons }) => {
            const selected = selectedGames.includes(game.bggId);
            return (
              <MotionPressable key={game.bggId}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onToggle(game.bggId)}
                  className={cn(
                    "focus-visible:outline-brand relative flex h-full w-full flex-col rounded-2xl border p-2 text-left shadow-xs transition-[border-color,background-color,box-shadow] focus-visible:outline-3 focus-visible:outline-offset-2",
                    selected
                      ? "border-brand bg-brand-soft shadow-card"
                      : "border-line bg-canvas hover:border-brand/55",
                  )}
                >
                  <GameCover
                    game={{
                      title: game.primaryName,
                      year: game.yearPublished,
                      imageUrl: game.imageUrl,
                      thumbnailUrl: game.thumbnailUrl,
                      ...(game.minPlayers != null && game.maxPlayers != null
                        ? {
                            players: [
                              game.minPlayers,
                              game.maxPlayers,
                            ] as const,
                          }
                        : {}),
                    }}
                  />
                  <span className="mt-2 block w-full truncate px-1 font-black">
                    {game.primaryName}
                  </span>
                  <span className="text-muted mt-1 line-clamp-2 min-h-8 px-1 text-[0.68rem] leading-4 font-semibold">
                    {reasons.length > 0
                      ? reasons.join(" · ")
                      : "Popular on BoardGameGeek"}
                  </span>
                  {selected && (
                    <span className="bg-brand absolute top-3 right-3 grid size-8 place-items-center rounded-full text-white shadow-md">
                      <Check aria-hidden="true" className="size-4" />
                    </span>
                  )}
                </button>
              </MotionPressable>
            );
          })}
        </MotionStagger>
      )}

      {activeState !== "loading" &&
        searching &&
        visibleMatches.length === 0 &&
        searchState !== "error" && (
          <p className="text-muted mt-6 rounded-2xl py-10 text-center font-semibold">
            No matching games found. Try a shorter or alternate title.
          </p>
        )}

      {canLoadMore && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadMoreState === "loading"}
            className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl border px-5 font-bold focus-visible:outline-3 disabled:cursor-wait disabled:opacity-70"
          >
            {loadMoreState === "loading"
              ? "Loading"
              : m.common.actions.loadMore}
          </button>
          {loadMoreState === "error" && (
            <p className="text-warning-ink mt-2 text-sm" role="alert">
              We could not load more games. Please try again.
            </p>
          )}
        </div>
      )}

      {selectedGames.length > 0 && onClearSelection && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onClearSelection}
            className="border-line text-muted hover:border-danger/45 hover:bg-danger-soft hover:text-danger focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            <X aria-hidden="true" className="size-4" />
            Clear selected games
          </button>
        </div>
      )}
    </div>
  );
}

async function fetchSearchPage(
  query: string,
  cursor: string | null,
  signal?: AbortSignal,
): Promise<CatalogDiscoveryResult> {
  const params = new URLSearchParams({
    q: query,
    sort: "relevance",
    limit: String(PAGE_SIZE),
  });
  if (cursor) params.set("cursor", cursor);
  const response = await fetch(`/api/catalog/discover?${params.toString()}`, {
    signal,
    headers: { accept: "application/json" },
  });
  if (response.ok) return (await response.json()) as CatalogDiscoveryResult;

  // Keep onboarding usable while catalog v2 is intentionally disabled in a
  // local or staged environment. The legacy endpoint has no cursor contract.
  if (response.status !== 404 || cursor)
    throw new Error("catalog search failed");
  const fallback = await fetch(
    `/api/catalog/search?q=${encodeURIComponent(query)}`,
    {
      signal,
      headers: { accept: "application/json" },
    },
  );
  if (!fallback.ok) throw new Error("catalog search failed");
  const fallbackPayload = (await fallback.json()) as {
    data: { games: CatalogGamePreview[] };
    requestId?: string;
    fetchedAt?: string;
  };
  return {
    items: fallbackPayload.data.games.map(toDiscoveryItem),
    pageInfo: { nextCursor: null, hasNextPage: false },
    resultCount: fallbackPayload.data.games.length,
    catalogSnapshotAt: fallbackPayload.fetchedAt ?? new Date().toISOString(),
    detailFreshness: { newestAt: null, coverage: "partial" },
    coverage: "hydrated-subset",
    detailHydration: { status: "idle", candidateIds: [] },
    requestId: fallbackPayload.requestId ?? crypto.randomUUID(),
  };
}

function toDiscoveryItem(game: CatalogGamePreview): CatalogDiscoveryItem {
  return {
    ...game,
    gameRank: null,
    averageRating: game.bggRating,
    detailAvailable: Boolean(game.imageUrl || game.thumbnailUrl),
  };
}

function mergeUniqueSearchItems(
  current: CatalogDiscoveryItem[],
  next: CatalogDiscoveryItem[],
) {
  const merged = new Map(current.map((item) => [item.bggId, item]));
  next.forEach((item) => merged.set(item.bggId, item));
  return [...merged.values()];
}

function hasCoverImage(game: CatalogGamePreview | CatalogDiscoveryItem) {
  return Boolean(game.thumbnailUrl || game.imageUrl);
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}
