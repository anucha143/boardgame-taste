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
      if (!current || play.playedOn > current) dates.set(play.gameId, play.playedOn);
    }
    return dates;
  }, [plays]);

  const items = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return library
      .filter((entry) => filter === "all" || entry.statuses.includes(filter))
      .map((entry) => ({ entry, game: catalog.get(entry.gameId) }))
      .filter((item) => item.game)
      .filter((item) => !needle || item.game!.title.toLocaleLowerCase().includes(needle))
      .sort((a, b) => {
        if (sort === "name") return a.game!.title.localeCompare(b.game!.title);
        if (sort === "rating") return (b.entry.personalRating ?? 0) - (a.entry.personalRating ?? 0);
        if (sort === "played")
          return (lastPlayed.get(b.entry.gameId) ?? "").localeCompare(
            lastPlayed.get(a.entry.gameId) ?? "",
          );
        return b.entry.addedAt.localeCompare(a.entry.addedAt);
      });
  }, [catalog, filter, lastPlayed, library, query, sort]);
  const visibleItems = items.slice(0, visibleCount);

  const filters: Array<{ key: Filter; label: string }> = [
    { key: "all", label: m.library.allGames },
    { key: "favorite", label: m.library.favorites },
    { key: "wantToPlay", label: m.library.wantToPlay },
    { key: "played", label: m.library.played },
    { key: "owned", label: m.library.owned },
    { key: "wantToBuy", label: m.game.statusWantToBuy },
    { key: "learning", label: m.game.statusLearning },
    { key: "disliked", label: m.game.statusNotInterested },
  ];

  return (
    <>
      <div className="mt-8 rounded-3xl border border-line bg-surface p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{m.library.filterLabel}</span>
            <Search aria-hidden="true" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(24);
              }}
              placeholder={m.search.placeholder}
              className="min-h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
            />
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0" role="group" aria-label={m.library.filterLabel}>
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={filter === item.key}
                onClick={() => {
                  setFilter(item.key);
                  setVisibleCount(24);
                }}
                className={cn(
                  "min-h-11 shrink-0 rounded-xl border px-3 text-sm font-bold focus-visible:outline-3 focus-visible:outline-brand",
                  filter === item.key
                    ? "border-brand bg-brand-soft text-brand-ink"
                    : "border-line bg-canvas text-muted hover:text-ink",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-canvas px-3 text-sm font-bold text-muted">
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            <span className="sr-only">{m.library.sortLabel}</span>
            <select value={sort} onChange={(event) => { setSort(event.target.value as Sort); setVisibleCount(24); }} className="bg-transparent text-ink outline-none">
              <option value="recent">{m.library.sortRecentlyAdded}</option>
              <option value="played">{m.library.sortRecentlyPlayed}</option>
              <option value="name">{m.library.sortName}</option>
              <option value="rating">{m.library.sortPersonalRating}</option>
            </select>
          </label>
          <div className="hidden rounded-xl border border-line bg-canvas p-1 sm:flex" role="group" aria-label="View">
            <button type="button" onClick={() => setView("grid")} aria-pressed={view === "grid"} aria-label={m.library.viewGrid} className={cn("grid size-9 place-items-center rounded-lg", view === "grid" && "bg-brand-soft text-brand")}>
              <Grid2X2 aria-hidden="true" className="size-4" />
            </button>
            <button type="button" onClick={() => setView("list")} aria-pressed={view === "list"} aria-label={m.library.viewList} className={cn("grid size-9 place-items-center rounded-lg", view === "list" && "bg-brand-soft text-brand")}>
              <List aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <p className="mt-5 text-sm font-bold text-muted" aria-live="polite">
        {items.length} {items.length === 1 ? "game" : "games"}
      </p>

      {items.length > 0 ? (
        <div className={cn("mt-4 grid gap-4", view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1")}>
          {visibleItems.map(({ entry, game }) => (
            <div key={game!.bggId} className="min-w-0">
              <GameCard locale={locale} game={game!} layout={view} />
              <p className="px-2 pt-2 text-xs font-semibold leading-5 text-muted">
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
        <div className="mt-4 rounded-3xl border border-dashed border-strong bg-surface/50 px-5 py-14 text-center">
          <h2 className="text-2xl font-black">{filter === "all" && !query ? m.library.emptyTitle : m.library.filteredEmptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md leading-7 text-muted">
            {filter === "all" && !query ? m.library.emptyDescription : m.search.noResultsDescription}
          </p>
          {(filter !== "all" || query) && (
            <button type="button" onClick={() => { setFilter("all"); setQuery(""); }} className="mt-5 min-h-11 rounded-xl bg-brand px-4 font-bold text-white">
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
            className="min-h-11 rounded-xl border border-line bg-surface px-5 font-bold hover:border-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand"
          >
            {m.common.actions.loadMore}
          </button>
        </div>
      )}
    </>
  );
}
