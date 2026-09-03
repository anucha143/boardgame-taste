"use client";

import { Check, LoaderCircle, Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { MotionPressable, MotionStagger } from "@/components/motion-reveal";
import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import type { CatalogGamePreview } from "@/modules/catalog/dto";
import { rankGamesForPreferences } from "@/modules/catalog/preference-match";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import type { DemoProfile } from "@/modules/demo/types";

type LoadState = "loading" | "success" | "error";

export function OnboardingGamePicker({
  locale,
  profile,
  selectedGames,
  onToggle,
  onClearSelection,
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
  const [searchResults, setSearchResults] = useState<CatalogGamePreview[]>([]);
  const [query, setQuery] = useState("");
  const [catalogState, setCatalogState] = useState<LoadState>("loading");
  const [searchState, setSearchState] = useState<LoadState>("success");
  const [visibleCount, setVisibleCount] = useState(18);
  const [catalogRefresh, setCatalogRefresh] = useState(0);
  const [catalogExpanding, setCatalogExpanding] = useState(false);
  const deferredQuery = useDeferredValue(query.trim());
  const selectedCatalog = useCatalogGames(selectedGames);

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
        if (controller.signal.aborted) return;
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
    let refreshTimer: number | undefined;
    async function search(refresh = false, attempt = 0) {
      try {
        const response = await fetch(
          "/api/catalog/search?q=" + encodeURIComponent(deferredQuery),
          {
            signal: controller.signal,
            cache: "no-store",
            headers: { accept: "application/json" },
          },
        );
        if (!response.ok) throw new Error("catalog search failed");
        const payload = (await response.json()) as {
          data: { games: CatalogGamePreview[] };
        };
        if (controller.signal.aborted) return;
        if (refresh) {
          const updated = new Map(
            payload.data.games.map((game) => [game.bggId, game]),
          );
          setSearchResults((current) =>
            current.map((game) => {
              const next = updated.get(game.bggId);
              return next && (next.imageUrl || next.thumbnailUrl) ? next : game;
            }),
          );
        } else {
          setSearchResults(payload.data.games);
          setSearchState("success");
        }
        const delay = [3000, 8000, 20000][attempt];
        if (
          delay &&
          payload.data.games.some(
            (game) => !game.imageUrl && !game.thumbnailUrl,
          )
        )
          refreshTimer = window.setTimeout(
            () => void search(true, attempt + 1),
            delay,
          );
      } catch {
        if (!controller.signal.aborted && !refresh) setSearchState("error");
      }
    }
    const timer = window.setTimeout(() => void search(), 280);
    const refreshOnFocus = () => {
      window.clearTimeout(refreshTimer);
      void search(true, 3);
    };
    window.addEventListener("focus", refreshOnFocus);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(refreshTimer);
      controller.abort();
      window.removeEventListener("focus", refreshOnFocus);
    };
  }, [deferredQuery]);

  const rankedCatalog = useMemo(
    () => rankGamesForPreferences(catalog, profile).map(({ game }) => game),
    [catalog, profile],
  );
  // Search order comes from title relevance. Missing cover art must never
  // remove a matching title or change which games can be selected.
  const searching = deferredQuery.length >= 2;
  const loading = (searching ? searchState : catalogState) === "loading";
  const matches = searching ? searchResults : rankedCatalog;
  const visibleMatches = matches.slice(0, visibleCount);

  return (
    <div className="mt-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-muted text-sm font-bold" aria-live="polite">
            {selectedGames.length} {selectionLabel}
            {selectedGames.length === 1 ? "" : "s"} selected
          </p>
        </div>
      </div>
      {selectedGames.length > 0 && (
        <ul aria-label="Selected games" className="mt-3 flex flex-wrap gap-2">
          {selectedGames.map((id) => {
            const name =
              [...catalog, ...searchResults].find((game) => game.bggId === id)
                ?.primaryName ??
              selectedCatalog.get(id)?.title ??
              `Game #${id}`;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onToggle(id)}
                  aria-label={`Remove ${name}`}
                  className="bg-brand-soft text-brand-ink focus-visible:outline-brand inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold"
                >
                  {name}
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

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
              setVisibleCount(18);
              if (nextQuery.trim() !== query.trim()) {
                setSearchState(
                  nextQuery.trim().length >= 2 ? "loading" : "success",
                );
              }
              if (nextQuery.trim().length < 2) {
                setSearchResults([]);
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
                setSearchResults([]);
                setSearchState("success");
                setVisibleCount(18);
              }}
              className="text-muted hover:bg-surface-strong focus-visible:outline-brand absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-lg focus-visible:outline-3"
              aria-label={m.common.actions.clear}
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </span>
      </label>

      {loading && (
        <div
          role="status"
          className="text-muted mt-6 flex items-center justify-center gap-2 rounded-2xl py-10 font-bold"
        >
          <LoaderCircle
            aria-hidden="true"
            className="size-5 animate-spin motion-reduce:animate-none"
          />
          Loading games…
        </div>
      )}

      {catalogState === "error" && deferredQuery.length < 2 && (
        <div className="border-warning-strong/30 bg-warning-soft text-warning-ink mt-5 rounded-2xl border p-4 text-sm leading-6">
          The suggested shelf is temporarily unavailable. You can still search
          BoardGameGeek by title above.
        </div>
      )}

      {searchState === "error" && deferredQuery.length >= 2 && (
        <div className="border-warning-strong/30 bg-warning-soft text-warning-ink mt-5 rounded-2xl border p-4 text-sm leading-6">
          We could not search BoardGameGeek just now. Check the title and try
          again.
        </div>
      )}

      {!loading && visibleMatches.length > 0 && (
        <MotionStagger className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visibleMatches.map((game) => {
            const selected = selectedGames.includes(game.bggId);
            return (
              <MotionPressable key={game.bggId}>
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={game.primaryName}
                  disabled={
                    !selected &&
                    maximum !== undefined &&
                    selectedGames.length >= maximum
                  }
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

      {!loading &&
        deferredQuery.length >= 2 &&
        visibleMatches.length === 0 &&
        searchState !== "error" && (
          <p className="text-muted mt-6 rounded-2xl py-10 text-center font-semibold">
            No matching games found. Try a shorter or alternate title.
          </p>
        )}

      {visibleCount < matches.length && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((current) => current + 18)}
            className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl border px-5 font-bold focus-visible:outline-3"
          >
            {m.common.actions.loadMore}
          </button>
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
