"use client";

import { Grid2X2, List, Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";

import { GameCard } from "@/components/game-card";
import { getMessages, type Locale } from "@/i18n";
import { formatDate } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import type { GameStatus } from "@/modules/demo/types";

type Filter = "all" | GameStatus;
type Sort = "recent" | "played" | "name" | "rating";

export function LibraryClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { library, plays } = useDemoStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [visibleCount, setVisibleCount] = useState(24);
  const catalog = useCatalogGames(library.map((entry) => entry.gameId));
  const lastPlayed = useMemo(() => {
    const dates = new Map<number, string>();
    for (const play of plays) {
      const current = dates.get(play.gameId);
      if (!current || play.playedOn > current)
        dates.set(play.gameId, play.playedOn);
    }
    return dates;
  }, [plays]);

  const items = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return library
      .filter((entry) => filter === "all" || entry.statuses.includes(filter))
      .map((entry) => ({ entry, game: catalog.get(entry.gameId) }))
      .filter((item) => item.game)
      .filter(
        (item) =>
          !needle || item.game!.title.toLocaleLowerCase().includes(needle),
      )
      .sort((a, b) => {
        if (sort === "name") return a.game!.title.localeCompare(b.game!.title);
        if (sort === "rating")
          return (b.entry.personalRating ?? 0) - (a.entry.personalRating ?? 0);
        if (sort === "played")
          return (lastPlayed.get(b.entry.gameId) ?? "").localeCompare(
            lastPlayed.get(a.entry.gameId) ?? "",
          );
        return b.entry.addedAt.localeCompare(a.entry.addedAt);
      });
  }, [catalog, filter, lastPlayed, library, query, sort]);
  const visibleItems = items.slice(0, visibleCount);

  const statusCounts = useMemo(() => {
    const counts = new Map<GameStatus, number>();
    for (const entry of library) {
      for (const status of new Set(entry.statuses)) {
        counts.set(status, (counts.get(status) ?? 0) + 1);
      }
    }
    return counts;
  }, [library]);
  const filters: Array<{ key: Filter; label: string; count: number }> = [
    { key: "all", label: m.library.allGames, count: library.length },
    {
      key: "favorite",
      label: m.library.favorites,
      count: statusCounts.get("favorite") ?? 0,
    },
    {
      key: "wantToPlay",
      label: m.library.wantToPlay,
      count: statusCounts.get("wantToPlay") ?? 0,
    },
    {
      key: "played",
      label: m.library.played,
      count: statusCounts.get("played") ?? 0,
    },
    {
      key: "owned",
      label: m.library.owned,
      count: statusCounts.get("owned") ?? 0,
    },
    {
      key: "wantToBuy",
      label: m.game.statusWantToBuy,
      count: statusCounts.get("wantToBuy") ?? 0,
    },
    {
      key: "learning",
      label: m.game.statusLearning,
      count: statusCounts.get("learning") ?? 0,
    },
    {
      key: "disliked",
      label: m.game.statusNotInterested,
      count: statusCounts.get("disliked") ?? 0,
    },
  ];
  const visibleFilters = filters.filter(
    (item) => item.key === "all" || item.count > 0 || item.key === filter,
  );

  return (
    <>
      <div
        className="border-line bg-surface mt-8 rounded-3xl border p-4 shadow-xs sm:p-5"
        data-testid="library-controls"
      >
        <div className="grid gap-3 lg:grid-cols-[minmax(18rem,1fr)_auto] lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{m.library.filterLabel}</span>
            <Search
              aria-hidden="true"
              className="text-muted absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(24);
              }}
              placeholder={m.search.placeholder}
              className="border-line bg-canvas focus:border-brand focus:ring-brand/18 min-h-11 w-full rounded-xl border pr-3 pl-10 outline-none focus:ring-3"
            />
          </label>
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:flex-nowrap">
            <label className="border-line bg-canvas text-muted flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border px-3 text-sm font-bold sm:flex-none">
              <SlidersHorizontal
                aria-hidden="true"
                className="size-4 shrink-0"
              />
              <span className="sr-only">{m.library.sortLabel}</span>
              <select
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as Sort);
                  setVisibleCount(24);
                }}
                className="text-ink min-w-0 flex-1 bg-transparent outline-none"
              >
                <option value="recent">{m.library.sortRecentlyAdded}</option>
                <option value="played">{m.library.sortRecentlyPlayed}</option>
                <option value="name">{m.library.sortName}</option>
                <option value="rating">{m.library.sortPersonalRating}</option>
              </select>
            </label>
            <div
              className="border-line bg-canvas flex shrink-0 rounded-xl border p-1"
              role="group"
              aria-label={m.library.viewLabel}
            >
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-pressed={view === "grid"}
                aria-label={m.library.viewGrid}
                className={cn(
                  "grid size-9 place-items-center rounded-lg",
                  view === "grid" && "bg-brand-soft text-brand",
                )}
              >
                <Grid2X2 aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-pressed={view === "list"}
                aria-label={m.library.viewList}
                className={cn(
                  "grid size-9 place-items-center rounded-lg",
                  view === "list" && "bg-brand-soft text-brand",
                )}
              >
                <List aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        </div>
        <div className="border-line mt-4 border-t pt-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <p className="text-sm font-black">{m.library.statusFilterTitle}</p>
            <p className="text-muted text-xs leading-5">
              {m.library.statusFilterHelp}
            </p>
          </div>
          <div
            className="mt-3 flex flex-wrap gap-2"
            role="group"
            aria-label={m.library.filterLabel}
          >
            {visibleFilters.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={filter === item.key}
                onClick={() => {
                  setFilter(item.key);
                  setVisibleCount(24);
                }}
                className={cn(
                  "focus-visible:outline-brand inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm font-bold focus-visible:outline-3",
                  filter === item.key
                    ? "border-brand bg-brand-soft text-brand-ink"
                    : "border-line bg-canvas text-muted hover:border-brand hover:text-ink",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 text-xs",
                    filter === item.key
                      ? "bg-canvas/80 text-brand-ink"
                      : "bg-surface-strong text-muted",
                  )}
                >
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-muted mt-5 text-sm font-bold" aria-live="polite">
        {items.length} {items.length === 1 ? "game" : "games"}
      </p>

      {items.length > 0 ? (
        <div
          className={cn(
            "mt-4 grid gap-4",
            view === "grid"
              ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              : "grid-cols-1",
          )}
        >
          {visibleItems.map(({ entry, game }) => (
            <div key={game!.bggId} className="min-w-0">
              <GameCard locale={locale} game={game!} layout={view} />
              <p className="text-muted px-2 pt-2 text-xs leading-5 font-semibold">
                {m.library.addedAt.replace(
                  "{date}",
                  formatDate(entry.addedAt, locale),
                )}
                {" · "}
                {m.library.updatedAt.replace(
                  "{date}",
                  formatDate(entry.updatedAt, locale),
                )}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="border-strong bg-surface/50 mt-4 rounded-3xl border border-dashed px-5 py-14 text-center">
          <h2 className="text-2xl font-black">
            {filter === "all" && !query
              ? m.library.emptyTitle
              : m.library.filteredEmptyTitle}
          </h2>
          <p className="text-muted mx-auto mt-2 max-w-md leading-7">
            {filter === "all" && !query
              ? m.library.emptyDescription
              : m.search.noResultsDescription}
          </p>
          {(filter !== "all" || query) && (
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setQuery("");
              }}
              className="bg-brand mt-5 min-h-11 rounded-xl px-4 font-bold text-white"
            >
              {m.library.filteredEmptyCta}
            </button>
          )}
        </div>
      )}
      {visibleCount < items.length && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((current) => current + 24)}
            className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl border px-5 font-bold focus-visible:outline-3"
          >
            {m.common.actions.loadMore}
          </button>
        </div>
      )}
    </>
  );
}
