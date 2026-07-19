"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { BggAttribution } from "@/components/bgg-attribution";
import { CatalogFreshness } from "@/components/catalog-freshness";
import { GameCard } from "@/components/game-card";
import { getMessages, type Locale } from "@/i18n";
import { trackProductEvent } from "@/lib/product-events.client";
import type { CatalogGameSummary } from "@/modules/catalog/dto";
import { DEMO_GAMES, getDemoGame } from "@/modules/demo/data";

export function DiscoverClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const [query, setQuery] = useState("");
  const [players, setPlayers] = useState("any");
  const [duration, setDuration] = useState("any");
  const [remoteGames, setRemoteGames] = useState<CatalogGameSummary[] | null>(
    null,
  );
  const [retryNonce, setRetryNonce] = useState(0);
  const [visiblePage, setVisiblePage] = useState(1);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  const [searchState, setSearchState] = useState<
    "initial" | "loading" | "success" | "cached" | "error"
  >("initial");
  const deferredQuery = useDeferredValue(query.trim());

  useEffect(() => {
    if (deferredQuery.length < 2) return;
    const controller = new AbortController();
    let slowTimer: number | undefined;
    const clearSlowTimer = () => {
      if (slowTimer !== undefined) window.clearTimeout(slowTimer);
      slowTimer = undefined;
    };
    const timer = window.setTimeout(() => {
      setIsSlow(false);
      slowTimer = window.setTimeout(() => setIsSlow(true), 2_500);
      void fetch(`/api/catalog/search?q=${encodeURIComponent(deferredQuery)}`, {
        signal: controller.signal,
        headers: { accept: "application/json" },
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("search failed");
          return (await response.json()) as {
            data: { games: CatalogGameSummary[] };
            cache: "miss" | "fresh" | "stale";
            fetchedAt: string;
          };
        })
        .then((payload) => {
          clearSlowTimer();
          setRemoteGames(payload.data.games.slice(0, 50));
          setFetchedAt(payload.fetchedAt);
          setIsSlow(false);
          setSearchState(payload.cache === "stale" ? "cached" : "success");
          trackProductEvent("search_completed", {
            resultCount: payload.data.games.length,
            cache: payload.cache,
          });
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError")
            return;
          clearSlowTimer();
          setRemoteGames(null);
          setFetchedAt(null);
          setIsSlow(false);
          setSearchState("error");
        });
    }, 320);
    return () => {
      window.clearTimeout(timer);
      clearSlowTimer();
      controller.abort();
    };
  }, [deferredQuery, retryNonce]);

  const results = useMemo(() => {
    if (deferredQuery.length < 2) return [];
    const needle = deferredQuery.toLocaleLowerCase();
    const sourceGames = remoteGames
      ? remoteGames.map(
          (game) =>
            getDemoGame(game.bggId) ?? {
              bggId: game.bggId,
              title: game.primaryName,
              year: game.yearPublished,
            },
        )
      : DEMO_GAMES;
    return sourceGames.filter((game) => {
      const matchesQuery =
        game.title.toLocaleLowerCase().includes(needle) ||
        ("categories" in game &&
          game.categories.some((item) =>
            item.toLocaleLowerCase().includes(needle),
          )) ||
        ("mechanics" in game &&
          game.mechanics.some((item) =>
            item.toLocaleLowerCase().includes(needle),
          ));
      const playerCount = Number(players);
      const matchesPlayers =
        players === "any" ||
        !("players" in game) ||
        (game.players[0] <= playerCount && game.players[1] >= playerCount);
      const maxDuration = Number(duration);
      const matchesDuration =
        duration === "any" ||
        !("playtime" in game) ||
        game.playtime[0] <= maxDuration;
      return matchesQuery && matchesPlayers && matchesDuration;
    });
  }, [deferredQuery, duration, players, remoteGames]);

  const hasFilters = players !== "any" || duration !== "any";
  const visibleResults = results.slice(0, visiblePage * 10);
  const countMessage =
    results.length === 1
      ? m.search.resultCountOne
      : m.search.resultCountOther.replace("{count}", String(results.length));

  function clearFilters() {
    setPlayers("any");
    setDuration("any");
    setVisiblePage(1);
  }

  return (
    <>
      <div className="border-line bg-surface mt-8 rounded-3xl border p-4 shadow-xs sm:p-6">
        <label
          htmlFor="game-search"
          className="text-ink block text-sm font-bold"
        >
          {m.search.label}
        </label>
        <div className="relative mt-2">
          <Search
            aria-hidden="true"
            className="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
          />
          <input
            id="game-search"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setRemoteGames(null);
              setFetchedAt(null);
              setIsSlow(false);
              setVisiblePage(1);
              setSearchState(next.trim().length >= 2 ? "loading" : "initial");
            }}
            placeholder={m.search.placeholder}
            className="border-strong bg-canvas text-ink placeholder:text-subtle focus:border-brand focus:ring-brand/18 min-h-14 w-full rounded-2xl border pr-12 pl-12 text-base transition-colors outline-none focus:ring-3"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setRemoteGames(null);
                setFetchedAt(null);
                setIsSlow(false);
                setVisiblePage(1);
                setSearchState("initial");
              }}
              className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-xl focus-visible:outline-3"
              aria-label={m.common.actions.clear}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="text-muted grid gap-1.5 text-sm font-bold">
            {m.search.playersFilter}
            <select
              value={players}
              onChange={(event) => {
                setPlayers(event.target.value);
                setVisiblePage(1);
              }}
              className="border-line bg-canvas text-ink focus:border-brand focus:ring-brand/18 min-h-11 min-w-36 rounded-xl border px-3 outline-none focus:ring-3"
            >
              <option value="any">{m.library.allGames}</option>
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <option value={count} key={count}>
                  {count} {count === 1 ? "player" : "players"}
                </option>
              ))}
            </select>
          </label>
          <label className="text-muted grid gap-1.5 text-sm font-bold">
            {m.search.timeFilter}
            <select
              value={duration}
              onChange={(event) => {
                setDuration(event.target.value);
                setVisiblePage(1);
              }}
              className="border-line bg-canvas text-ink focus:border-brand focus:ring-brand/18 min-h-11 min-w-40 rounded-xl border px-3 outline-none focus:ring-3"
            >
              <option value="any">{m.library.allGames}</option>
              {[30, 45, 60, 90].map((minutes) => (
                <option value={minutes} key={minutes}>
                  ≤ {minutes} min
                </option>
              ))}
            </select>
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
            >
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {m.common.actions.clearAll}
            </button>
          )}
        </div>
      </div>

      <div className="mt-8" aria-live="polite" aria-atomic="true">
        {query.trim().length === 0 ? (
          <div className="border-strong bg-surface/50 rounded-3xl border border-dashed px-5 py-14 text-center">
            <span className="bg-brand-soft text-brand mx-auto grid size-13 place-items-center rounded-2xl">
              <Search aria-hidden="true" className="size-6" />
            </span>
            <h2 className="mt-5 text-2xl font-black tracking-[-0.03em]">
              {m.search.initialTitle}
            </h2>
            <p className="text-muted mx-auto mt-2 max-w-lg leading-7 text-pretty">
              {m.search.initialDescription}
            </p>
          </div>
        ) : query.trim().length < 2 ? (
          <p className="bg-warning-soft text-warning-ink rounded-2xl px-4 py-3 text-sm font-semibold">
            {m.search.minCharacters.replace("{min}", "2")}
          </p>
        ) : searchState === "loading" ? (
          <div className="grid gap-3" role="status" aria-busy="true">
            <div>
              <p className="text-muted text-sm font-bold">
                {isSlow ? m.search.slowTitle : m.search.searching}
              </p>
              {isSlow && (
                <p className="text-muted mt-1 text-sm leading-6 text-pretty">
                  {m.search.slowDescription}
                </p>
              )}
            </div>
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="bg-surface-strong h-32 animate-pulse rounded-2xl motion-reduce:animate-none"
              />
            ))}
          </div>
        ) : searchState === "error" ? (
          <div className="border-warning-strong/30 bg-warning-soft rounded-3xl border px-5 py-8">
            <h2 className="text-warning-ink text-xl font-black">
              {m.search.unavailableTitle}
            </h2>
            <p className="text-warning-ink/80 mt-2 leading-7">
              {m.search.unavailableDescription}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchState("loading");
                setRetryNonce((current) => current + 1);
              }}
              className="bg-warning-ink focus-visible:outline-brand mt-4 min-h-11 rounded-xl px-4 font-bold text-white focus-visible:outline-3"
            >
              {m.common.actions.retry}
            </button>
          </div>
        ) : results.length > 0 ? (
          <>
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black">{countMessage}</h2>
              </div>
              <BggAttribution locale={locale} compact />
            </div>
            {fetchedAt && (
              <div className="mb-4">
                <CatalogFreshness
                  cache={searchState === "cached" ? "stale" : "fresh"}
                  fetchedAt={fetchedAt}
                  locale={locale}
                />
              </div>
            )}
            <div className="grid gap-3">
              {visibleResults.map((game) => (
                <GameCard
                  key={game.bggId}
                  locale={locale}
                  game={game}
                  layout="list"
                />
              ))}
            </div>
            {visibleResults.length < results.length && (
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => setVisiblePage((current) => current + 1)}
                  className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl border px-5 font-bold focus-visible:outline-3"
                >
                  {m.common.actions.loadMore}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="border-line bg-surface rounded-3xl border px-5 py-14 text-center">
            <h2 className="text-2xl font-black tracking-[-0.03em]">
              {m.search.noResultsTitle.replace("{query}", query.trim())}
            </h2>
            <p className="text-muted mx-auto mt-2 max-w-lg leading-7 text-pretty">
              {m.search.noResultsDescription}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-5 inline-flex min-h-11 items-center rounded-xl px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
              >
                {m.library.filteredEmptyCta}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
