"use client";

import { Flame, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { BggAttribution } from "@/components/bgg-attribution";
import { CatalogFreshness } from "@/components/catalog-freshness";
import { GameCard } from "@/components/game-card";
import { getMessages, type Locale } from "@/i18n";
import { trackProductEvent } from "@/lib/product-events.client";
import type {
  CatalogGamePreview,
  CatalogHotPreview,
} from "@/modules/catalog/dto";
import { getDemoGame } from "@/modules/demo/data";

type SearchState = "initial" | "loading" | "success" | "cached" | "error";
type HotState = "loading" | "success" | "error";

interface DisplayGame {
  bggId: number;
  title: string;
  year: number | null;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  players?: readonly [number, number];
  playtime?: readonly [number, number];
  bggRating?: number | null;
  complexity?: number | null;
  categories: string[];
  mechanics: string[];
  cover?: { background: string; foreground: string };
}

export function DiscoverClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const [query, setQuery] = useState("");
  const [players, setPlayers] = useState("any");
  const [duration, setDuration] = useState("any");
  const [category, setCategory] = useState("any");
  const [mechanic, setMechanic] = useState("any");
  const [hotCategory, setHotCategory] = useState("all");
  const [hotGames, setHotGames] = useState<CatalogHotPreview[]>([]);
  const [hotState, setHotState] = useState<HotState>("loading");
  const [remoteGames, setRemoteGames] = useState<CatalogGamePreview[] | null>(
    null,
  );
  const [retryNonce, setRetryNonce] = useState(0);
  const [visiblePage, setVisiblePage] = useState(1);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  const [searchState, setSearchState] = useState<SearchState>("initial");
  const deferredQuery = useDeferredValue(query.trim());

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/catalog/hot", {
      signal: controller.signal,
      headers: { accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("hot list failed");
        return (await response.json()) as {
          data: { games: CatalogHotPreview[] };
        };
      })
      .then((payload) => {
        setHotGames(payload.data.games.slice(0, 12));
        setHotState("success");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setHotState("error");
      });
    return () => controller.abort();
  }, []);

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
            data: { games: CatalogGamePreview[] };
            cache: "miss" | "fresh" | "stale";
            fetchedAt: string;
          };
        })
        .then((payload) => {
          clearSlowTimer();
          setRemoteGames(payload.data.games);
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

  const searchGames = useMemo(
    () => (remoteGames ?? []).map(toDisplayGame),
    [remoteGames],
  );
  const hotDisplayGames = useMemo(
    () => hotGames.map(toDisplayGame),
    [hotGames],
  );
  const categoryOptions = useMemo(
    () => uniqueSorted(searchGames.flatMap((game) => game.categories)),
    [searchGames],
  );
  const mechanicOptions = useMemo(
    () => uniqueSorted(searchGames.flatMap((game) => game.mechanics)),
    [searchGames],
  );
  const hotCategories = useMemo(
    () =>
      uniqueSorted(hotDisplayGames.flatMap((game) => game.categories)).slice(
        0,
        10,
      ),
    [hotDisplayGames],
  );

  const results = useMemo(() => {
    const playerCount = Number(players);
    const maxDuration = Number(duration);
    return searchGames.filter((game) => {
      const matchesPlayers =
        players === "any" ||
        !game.players ||
        (game.players[0] <= playerCount && game.players[1] >= playerCount);
      const matchesDuration =
        duration === "any" || !game.playtime || game.playtime[0] <= maxDuration;
      const matchesCategory =
        category === "any" || game.categories.includes(category);
      const matchesMechanic =
        mechanic === "any" || game.mechanics.includes(mechanic);
      return (
        matchesPlayers && matchesDuration && matchesCategory && matchesMechanic
      );
    });
  }, [category, duration, mechanic, players, searchGames]);

  const filteredHotGames =
    hotCategory === "all"
      ? hotDisplayGames
      : hotDisplayGames.filter((game) => game.categories.includes(hotCategory));
  const hasFilters =
    players !== "any" ||
    duration !== "any" ||
    category !== "any" ||
    mechanic !== "any";
  const visibleResults = results.slice(0, visiblePage * 10);
  const countMessage =
    results.length === 1
      ? m.search.resultCountOne
      : m.search.resultCountOther.replace("{count}", String(results.length));

  function clearFilters() {
    setPlayers("any");
    setDuration("any");
    setCategory("any");
    setMechanic("any");
    setVisiblePage(1);
  }

  function resetSearch() {
    setQuery("");
    setRemoteGames(null);
    setFetchedAt(null);
    setIsSlow(false);
    setVisiblePage(1);
    setSearchState("initial");
    clearFilters();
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
              clearFilters();
              setSearchState(next.trim().length >= 2 ? "loading" : "initial");
            }}
            placeholder={m.search.placeholder}
            className="border-strong bg-canvas text-ink placeholder:text-subtle focus:border-brand focus:ring-brand/18 min-h-14 w-full appearance-none rounded-2xl border pr-12 pl-12 text-base transition-colors outline-none focus:ring-3 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={resetSearch}
              className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-xl focus-visible:outline-3"
              aria-label={m.common.actions.clear}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>

        {remoteGames && remoteGames.length > 0 && (
          <div className="border-line mt-5 grid gap-3 border-t pt-5 sm:grid-cols-2 lg:grid-cols-4">
            <FilterSelect
              label={m.search.playersFilter}
              value={players}
              onChange={setPlayers}
              options={[
                ["any", m.library.allGames],
                ...[1, 2, 3, 4, 5, 6].map(
                  (count) =>
                    [
                      String(count),
                      `${count} ${count === 1 ? "player" : "players"}`,
                    ] as const,
                ),
              ]}
            />
            <FilterSelect
              label={m.search.timeFilter}
              value={duration}
              onChange={setDuration}
              options={[
                ["any", m.library.allGames],
                ...[30, 45, 60, 90, 120].map(
                  (minutes) => [String(minutes), `≤ ${minutes} min`] as const,
                ),
              ]}
            />
            <FilterSelect
              label={m.search.categoryFilter}
              value={category}
              onChange={setCategory}
              options={[
                ["any", m.library.allGames],
                ...categoryOptions.map((option) => [option, option] as const),
              ]}
            />
            <FilterSelect
              label={m.search.mechanicFilter}
              value={mechanic}
              onChange={setMechanic}
              options={[
                ["any", m.library.allGames],
                ...mechanicOptions.map((option) => [option, option] as const),
              ]}
            />
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3 sm:col-span-2 lg:col-span-4 lg:justify-self-start"
              >
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                {m.common.actions.clearAll}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="mt-8" aria-live="polite" aria-atomic="true">
        {query.trim().length === 0 ? (
          <TrendingGames
            locale={locale}
            games={filteredHotGames}
            categories={hotCategories}
            selectedCategory={hotCategory}
            state={hotState}
            onCategoryChange={setHotCategory}
          />
        ) : query.trim().length < 2 ? (
          <p className="bg-warning-soft text-warning-ink rounded-2xl px-4 py-3 text-sm font-semibold">
            {m.search.minCharacters.replace("{min}", "2")}
          </p>
        ) : searchState === "loading" ? (
          <LoadingResults slow={isSlow} locale={locale} />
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
              <h2 className="text-lg font-black">{countMessage}</h2>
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

function TrendingGames({
  locale,
  games,
  categories,
  selectedCategory,
  state,
  onCategoryChange,
}: {
  locale: Locale;
  games: DisplayGame[];
  categories: string[];
  selectedCategory: string;
  state: HotState;
  onCategoryChange: (category: string) => void;
}) {
  const m = getMessages(locale);
  if (state === "loading") return <LoadingCards />;
  if (state === "error") {
    return (
      <div className="border-strong bg-surface/50 rounded-3xl border border-dashed px-5 py-12 text-center">
        <Search className="text-brand mx-auto size-7" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-black">{m.search.initialTitle}</h2>
        <p className="text-muted mt-2">{m.search.initialDescription}</p>
      </div>
    );
  }
  return (
    <section>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-brand inline-flex items-center gap-2 text-sm font-black">
            <Flame aria-hidden="true" className="size-4" />
            {m.search.trendingEyebrow}
          </p>
          <h2 className="mt-1 text-3xl font-black tracking-[-0.04em]">
            {m.search.trendingTitle}
          </h2>
          <p className="text-muted mt-1">{m.search.trendingDescription}</p>
        </div>
        <BggAttribution locale={locale} compact />
      </div>
      {categories.length > 0 && (
        <div
          className="mt-5 flex gap-2 overflow-x-auto pb-2"
          aria-label={m.search.browseCategories}
        >
          {["all", ...categories].map((item) => {
            const active = selectedCategory === item;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => onCategoryChange(item)}
                className={`focus-visible:outline-brand min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-bold focus-visible:outline-3 ${
                  active
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-surface text-muted hover:border-brand hover:text-ink"
                }`}
              >
                {item === "all" ? m.search.allCategories : item}
              </button>
            );
          })}
        </div>
      )}
      {games.length > 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {games.map((game) => (
            <GameCard key={game.bggId} locale={locale} game={game} />
          ))}
        </div>
      ) : (
        <p className="bg-surface-strong text-muted mt-5 rounded-2xl p-5">
          {m.search.noCategoryGames}
        </p>
      )}
    </section>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<readonly [string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-muted grid gap-1.5 text-sm font-bold">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-line bg-canvas text-ink focus:border-brand focus:ring-brand/18 min-h-11 min-w-0 rounded-xl border px-3 outline-none focus:ring-3"
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function LoadingResults({ slow, locale }: { slow: boolean; locale: Locale }) {
  const m = getMessages(locale);
  return (
    <div className="grid gap-3" role="status" aria-busy="true">
      <div>
        <p className="text-muted text-sm font-bold">
          {slow ? m.search.slowTitle : m.search.searching}
        </p>
        {slow && (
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
  );
}

function LoadingCards() {
  return (
    <div className="grid gap-4" role="status" aria-busy="true">
      <p className="text-muted inline-flex items-center gap-2 text-sm font-bold">
        <Sparkles aria-hidden="true" className="size-4" />
        Loading games from BoardGameGeek…
      </p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="bg-surface-strong aspect-[4/6] animate-pulse rounded-3xl motion-reduce:animate-none"
          />
        ))}
      </div>
    </div>
  );
}

function toDisplayGame(
  game: CatalogGamePreview | CatalogHotPreview,
): DisplayGame {
  const fallback = getDemoGame(game.bggId);
  return {
    bggId: game.bggId,
    title: game.primaryName,
    year: game.yearPublished,
    imageUrl: game.imageUrl,
    thumbnailUrl: game.thumbnailUrl,
    ...(game.minPlayers != null && game.maxPlayers != null
      ? { players: [game.minPlayers, game.maxPlayers] as const }
      : fallback
        ? { players: fallback.players as readonly [number, number] }
        : {}),
    ...(game.minPlaytimeMinutes != null && game.maxPlaytimeMinutes != null
      ? {
          playtime: [game.minPlaytimeMinutes, game.maxPlaytimeMinutes] as const,
        }
      : fallback
        ? { playtime: fallback.playtime as readonly [number, number] }
        : {}),
    bggRating: game.bggRating ?? fallback?.bggRating ?? null,
    complexity: game.complexityWeight ?? fallback?.complexity ?? null,
    categories:
      game.categories.length > 0
        ? game.categories.map((item) => item.name)
        : (fallback?.categories ?? []),
    mechanics:
      game.mechanics.length > 0
        ? game.mechanics.map((item) => item.name)
        : (fallback?.mechanics ?? []),
    ...(fallback ? { cover: fallback.cover } : {}),
  };
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((left, right) =>
    left.localeCompare(right, "en", { sensitivity: "base" }),
  );
}
