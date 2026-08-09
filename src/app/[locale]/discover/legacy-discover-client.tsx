"use client";

import { Database, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { BggAttribution } from "@/components/bgg-attribution";
import { CatalogFreshness } from "@/components/catalog-freshness";
import { GameCard } from "@/components/game-card";
import { getMessages, type Locale } from "@/i18n";
import { trackProductEvent } from "@/lib/product-events.client";
import { getComplexityBand } from "@/modules/catalog/complexity";
import type { CatalogGamePreview } from "@/modules/catalog/dto";
import { getDemoGame } from "@/modules/demo/data";

type LoadState = "loading" | "success" | "error";
type SearchState = "initial" | "loading" | "success" | "cached" | "error";
type SortValue = "relevance" | "rating" | "name" | "year" | "complexity";

interface DisplayGame {
  bggId: number;
  type: "boardgame" | "boardgameexpansion";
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

export function LegacyDiscoverClient({
  locale,
  initialCategory = "any",
  initialMechanic = "any",
}: {
  locale: Locale;
  initialCategory?: string;
  initialMechanic?: string;
}) {
  const m = getMessages(locale);
  const [query, setQuery] = useState("");
  const [players, setPlayers] = useState("any");
  const [duration, setDuration] = useState("any");
  const [complexity, setComplexity] = useState("any");
  const [category, setCategory] = useState(initialCategory);
  const [mechanic, setMechanic] = useState(initialMechanic);
  const [gameType, setGameType] = useState("any");
  const [sort, setSort] = useState<SortValue>("relevance");
  const [indexedGames, setIndexedGames] = useState<CatalogGamePreview[]>([]);
  const [indexState, setIndexState] = useState<LoadState>("loading");
  const [indexExpanding, setIndexExpanding] = useState(false);
  const [expansionRefreshes, setExpansionRefreshes] = useState(0);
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
    void fetch("/api/catalog/browse", {
      signal: controller.signal,
      headers: { accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("catalog index failed");
        return (await response.json()) as {
          data: { games: CatalogGamePreview[]; expanding?: boolean };
          fetchedAt: string;
        };
      })
      .then((payload) => {
        setIndexedGames(payload.data.games);
        setFetchedAt(payload.fetchedAt);
        setIndexExpanding(
          Boolean(payload.data.expanding) && expansionRefreshes < 3,
        );
        setIndexState("success");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setIndexState("error");
      });
    return () => controller.abort();
  }, [expansionRefreshes, retryNonce]);

  useEffect(() => {
    if (!indexExpanding) return;
    const timer = window.setTimeout(() => {
      setIndexExpanding(false);
      setExpansionRefreshes((current) => current + 1);
    }, 7_000);
    return () => window.clearTimeout(timer);
  }, [indexExpanding]);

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
      setSearchState("loading");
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

  const indexedDisplayGames = useMemo(
    () => indexedGames.map(toDisplayGame),
    [indexedGames],
  );
  const searchGames = useMemo(
    () => (remoteGames ?? []).map(toDisplayGame),
    [remoteGames],
  );
  const optionGames = useMemo(
    () => mergeGames(indexedDisplayGames, searchGames),
    [indexedDisplayGames, searchGames],
  );
  const categoryOptions = useMemo(
    () => uniqueSorted(optionGames.flatMap((game) => game.categories)),
    [optionGames],
  );
  const mechanicOptions = useMemo(
    () => uniqueSorted(optionGames.flatMap((game) => game.mechanics)),
    [optionGames],
  );
  const featuredCategories = useMemo(
    () =>
      topValues(
        indexedDisplayGames.flatMap((game) => game.categories),
        12,
      ),
    [indexedDisplayGames],
  );

  const baseGames =
    deferredQuery.length >= 2 ? searchGames : indexedDisplayGames;
  const results = useMemo(() => {
    const playerCount = Number(players);
    const maxDuration = Number(duration);
    const filtered = baseGames.filter((game) => {
      const matchesPlayers =
        players === "any" ||
        Boolean(
          game.players &&
          (playerCount === 9
            ? game.players[1] >= 9
            : game.players[0] <= playerCount && game.players[1] >= playerCount),
        );
      const matchesDuration =
        duration === "any" ||
        Boolean(game.playtime && game.playtime[1] <= maxDuration);
      const matchesComplexity =
        complexity === "any" ||
        Boolean(
          game.complexity != null &&
          getComplexityBand(game.complexity).level === complexity,
        );
      const matchesCategory =
        category === "any" || game.categories.includes(category);
      const matchesMechanic =
        mechanic === "any" || game.mechanics.includes(mechanic);
      const matchesType = gameType === "any" || game.type === gameType;
      return (
        matchesPlayers &&
        matchesDuration &&
        matchesComplexity &&
        matchesCategory &&
        matchesMechanic &&
        matchesType
      );
    });
    return sortGames(filtered, sort, deferredQuery.length >= 2);
  }, [
    baseGames,
    category,
    complexity,
    deferredQuery.length,
    duration,
    gameType,
    mechanic,
    players,
    sort,
  ]);

  const activeFilterCount = [
    players,
    duration,
    complexity,
    category,
    mechanic,
    gameType,
  ].filter((value) => value !== "any").length;
  const visibleResults = results.slice(0, visiblePage * 12);
  const isSearching = deferredQuery.length >= 2;
  const countMessage = isSearching
    ? results.length === 1
      ? m.search.titleCountOne
      : m.search.titleCountOther.replace("{count}", String(results.length))
    : results.length === 1
      ? m.search.indexedCountOne
      : m.search.indexedCountOther.replace("{count}", String(results.length));

  function clearFilters() {
    setPlayers("any");
    setDuration("any");
    setComplexity("any");
    setCategory("any");
    setMechanic("any");
    setGameType("any");
    setVisiblePage(1);
  }

  function resetSearch() {
    setQuery("");
    setRemoteGames(null);
    setIsSlow(false);
    setVisiblePage(1);
    setSearchState("initial");
  }

  return (
    <>
      <section className="border-line bg-surface mt-8 rounded-[2rem] border p-4 shadow-xs sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-brand inline-flex items-center gap-2 text-sm font-black">
              <Sparkles aria-hidden="true" className="size-4" />
              {m.search.findYourFitEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-[-0.035em]">
              {m.search.findYourFitTitle}
            </h2>
            <p className="text-muted mt-1 max-w-2xl leading-6">
              {m.search.findYourFitDescription}
            </p>
          </div>
          <BggAttribution locale={locale} compact />
        </div>

        <label
          htmlFor="game-search"
          className="text-ink mt-6 block text-sm font-bold"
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
              const nextQuery = event.target.value;
              setQuery(nextQuery);
              setRemoteGames(null);
              setIsSlow(false);
              setVisiblePage(1);
              setSearchState(
                nextQuery.trim().length >= 2 ? "loading" : "initial",
              );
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
        {query.trim().length === 1 && (
          <p className="text-muted mt-2 text-sm">
            {m.search.minCharacters.replace("{min}", "2")}
          </p>
        )}

        <div className="border-line mt-6 border-t pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-black">
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {m.search.filtersTitle}
            </h3>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-brand hover:bg-brand-soft focus-visible:outline-brand min-h-10 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
              >
                {m.common.actions.clearAll} ·{" "}
                {m.search.activeFilters.replace(
                  "{count}",
                  String(activeFilterCount),
                )}
              </button>
            )}
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FilterSelect
              label={m.search.playersFilter}
              value={players}
              onChange={(value) => {
                setPlayers(value);
                setVisiblePage(1);
              }}
              options={[
                ["any", "Any group size"],
                ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(
                  (count) =>
                    [
                      String(count),
                      count === 9
                        ? m.search.playersNinePlus
                        : `${count} ${count === 1 ? "player" : "players"}`,
                    ] as const,
                ),
              ]}
            />
            <FilterSelect
              label={m.search.timeFilter}
              value={duration}
              onChange={(value) => {
                setDuration(value);
                setVisiblePage(1);
              }}
              options={[
                ["any", "Any length"],
                ...[20, 30, 45, 60, 90, 120, 180].map(
                  (minutes) =>
                    [String(minutes), `Up to ${minutes} min`] as const,
                ),
              ]}
            />
            <FilterSelect
              label={m.search.complexityFilter}
              value={complexity}
              onChange={(value) => {
                setComplexity(value);
                setVisiblePage(1);
              }}
              options={[
                ["any", "Any complexity"],
                ["light", "Light · up to 1.5"],
                ["easy", "Easy to learn · 1.5–2.5"],
                ["medium", "Medium · 2.5–3.5"],
                ["heavy", "Heavy · 3.5–4.25"],
                ["very-heavy", "Very heavy · 4.25–5"],
              ]}
            />
            <FilterSelect
              label={m.search.typeFilter}
              value={gameType}
              onChange={(value) => {
                setGameType(value);
                setVisiblePage(1);
              }}
              options={[
                ["any", "All game types"],
                ["boardgame", "Base games"],
                ["boardgameexpansion", "Expansions"],
              ]}
            />
            <FilterSelect
              label={m.search.categoryFilter}
              value={category}
              onChange={(value) => {
                setCategory(value);
                setVisiblePage(1);
              }}
              options={[
                ["any", "Any category"],
                ...(category !== "any" && !categoryOptions.includes(category)
                  ? ([[category, category]] as const)
                  : []),
                ...categoryOptions.map((option) => [option, option] as const),
              ]}
            />
            <FilterSelect
              label={m.search.mechanicFilter}
              value={mechanic}
              onChange={(value) => {
                setMechanic(value);
                setVisiblePage(1);
              }}
              options={[
                ["any", "Any mechanic"],
                ...(mechanic !== "any" && !mechanicOptions.includes(mechanic)
                  ? ([[mechanic, mechanic]] as const)
                  : []),
                ...mechanicOptions.map((option) => [option, option] as const),
              ]}
            />
            <FilterSelect
              label={m.search.sortLabel}
              value={sort}
              onChange={(value) => {
                setSort(value as SortValue);
                setVisiblePage(1);
              }}
              options={[
                [
                  "relevance",
                  isSearching ? m.search.sortRelevance : "Top rated",
                ],
                ["rating", "BGG rating"],
                ["name", m.search.sortName],
                ["year", m.search.sortYearNewest],
                ["complexity", "Complexity: light to heavy"],
              ]}
            />
          </div>
        </div>

        {featuredCategories.length > 0 && (
          <div className="mt-5">
            <p className="text-muted text-xs font-black tracking-[0.08em] uppercase">
              {m.search.browseCategories}
            </p>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {featuredCategories.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  onClick={() => {
                    setCategory(category === item ? "any" : item);
                    setVisiblePage(1);
                  }}
                  className={`focus-visible:outline-brand min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-bold focus-visible:outline-3 ${
                    category === item
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-canvas text-muted hover:border-brand hover:text-ink"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="mt-8" aria-live="polite" aria-atomic="true">
        {searchState === "loading" ? (
          <LoadingResults slow={isSlow} locale={locale} />
        ) : searchState === "error" && isSearching ? (
          <ErrorState
            title={m.search.unavailableTitle}
            description={m.search.unavailableDescription}
            retryLabel={m.common.actions.retry}
            onRetry={() => {
              setSearchState("loading");
              setRetryNonce((current) => current + 1);
            }}
          />
        ) : indexState === "loading" && !isSearching ? (
          <LoadingResults slow={false} locale={locale} />
        ) : indexState === "error" && !isSearching ? (
          <ErrorState
            title={m.search.indexUnavailableTitle}
            description={m.search.indexUnavailableDescription}
            retryLabel={m.common.actions.retry}
            onRetry={() => {
              setIndexState("loading");
              setRetryNonce((current) => current + 1);
            }}
          />
        ) : (
          <>
            <div className="mb-4">
              <div>
                <p className="text-brand inline-flex items-center gap-2 text-sm font-black">
                  <Database aria-hidden="true" className="size-4" />
                  {isSearching
                    ? m.search.titleMatches
                    : m.search.indexedEyebrow}
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-[-0.035em]">
                  {countMessage}
                </h2>
                {!isSearching && (
                  <>
                    <p className="border-warning-strong/30 bg-warning-soft text-warning-ink mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-bold">
                      {m.search.partialCatalogStatus}
                    </p>
                    <p className="text-muted mt-1 text-sm">
                      {m.search.indexedDescription}
                    </p>
                    {indexExpanding && (
                      <p
                        className="text-brand mt-2 text-sm font-semibold"
                        role="status"
                      >
                        {m.search.indexExpanding}
                      </p>
                    )}
                  </>
                )}
                {isSearching && (
                  <p className="text-muted mt-1 max-w-3xl text-sm leading-6 text-pretty">
                    {m.search.titleSearchDescription}
                  </p>
                )}
              </div>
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

            {visibleResults.length > 0 ? (
              <>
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
                  {isSearching
                    ? m.search.noResultsTitle.replace("{query}", query.trim())
                    : m.search.noFilteredGamesTitle}
                </h2>
                <p className="text-muted mx-auto mt-2 max-w-lg leading-7 text-pretty">
                  {m.search.noResultsDescription}
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-5 inline-flex min-h-11 items-center rounded-xl px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
                  >
                    {m.common.actions.clearAll}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </>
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

function ErrorState({
  title,
  description,
  retryLabel,
  onRetry,
}: {
  title: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className="border-warning-strong/30 bg-warning-soft rounded-3xl border px-5 py-8">
      <h2 className="text-warning-ink text-xl font-black">{title}</h2>
      <p className="text-warning-ink/80 mt-2 leading-7">{description}</p>
      <button
        type="button"
        onClick={onRetry}
        className="bg-warning-ink focus-visible:outline-brand mt-4 min-h-11 rounded-xl px-4 font-bold text-white focus-visible:outline-3"
      >
        {retryLabel}
      </button>
    </div>
  );
}

function toDisplayGame(game: CatalogGamePreview): DisplayGame {
  const fallback = getDemoGame(game.bggId);
  return {
    bggId: game.bggId,
    type: game.type,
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

function mergeGames(
  primary: DisplayGame[],
  secondary: DisplayGame[],
): DisplayGame[] {
  const merged = new Map(primary.map((game) => [game.bggId, game]));
  secondary.forEach((game) => merged.set(game.bggId, game));
  return [...merged.values()];
}

function sortGames(
  games: DisplayGame[],
  sort: SortValue,
  titleSearch: boolean,
): DisplayGame[] {
  if (sort === "relevance" && titleSearch) return games;
  return [...games].sort((left, right) => {
    if (sort === "name") {
      return left.title.localeCompare(right.title, "en", {
        sensitivity: "base",
      });
    }
    if (sort === "year") return (right.year ?? 0) - (left.year ?? 0);
    if (sort === "complexity") {
      return (left.complexity ?? 99) - (right.complexity ?? 99);
    }
    return (
      (right.bggRating ?? -1) - (left.bggRating ?? -1) ||
      left.title.localeCompare(right.title, "en", { sensitivity: "base" })
    );
  });
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((left, right) =>
    left.localeCompare(right, "en", { sensitivity: "base" }),
  );
}

function topValues(values: string[], limit: number): string[] {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts]
    .sort(
      ([left, leftCount], [right, rightCount]) =>
        rightCount - leftCount ||
        left.localeCompare(right, "en", { sensitivity: "base" }),
    )
    .slice(0, limit)
    .map(([value]) => value);
}
