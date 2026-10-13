"use client";

import { Grid2X2, List, Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";

import Link from "next/link";
import {
  useLibraryView,
  useGameShortlist,
} from "@/modules/demo/library-view-state";
import { PinnedGamesManager } from "@/components/pinned-games-manager";
import { EmptyShelfArt } from "@/components/empty-shelf-art";
import { GameCover } from "@/components/game-cover";
import { GameCard } from "@/components/game-card";
import { getMessages, type Locale } from "@/i18n";
import { formatDate } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import {
  libraryComparator,
  librarySorts,
  type LibrarySort,
} from "@/modules/demo/library-sort";
import type { GameStatus } from "@/modules/demo/types";

type Filter = "all" | GameStatus;
type Sort = LibrarySort;

export function LibraryClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { library, plays, accountId } = useDemoStore();
  const [{ filter, sort, query, view }, updateView] = useLibraryView(accountId);
  const setFilter = (filter: Filter) => updateView({ filter });
  const setSort = (sort: Sort) => updateView({ sort });
  const setQuery = (query: string) => updateView({ query });
  const setView = (view: "grid" | "list") => updateView({ view });
  const [retryNonce, setRetryNonce] = useState(0);
  const [players, setPlayers] = useState("");
  const [minutes, setMinutes] = useState("");
  const [shortlist, setShortlist] = useGameShortlist(accountId);
  const activeShortlist = shortlist.filter((id) =>
    library.some((entry) => entry.gameId === id),
  );
  const [visibleCount, setVisibleCount] = useState(24);
  const catalog = useCatalogGames(
    library.map((entry) => entry.gameId),
    retryNonce,
  );
  const [pickedId, setPickedId] = useState<number | null>(null);

  const items = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return library
      .filter((entry) => filter === "all" || entry.statuses.includes(filter))
      .map((entry) => ({ entry, game: catalog.get(entry.gameId) }))
      .filter(
        (item) =>
          !needle ||
          !item.game ||
          item.game.title.toLocaleLowerCase().includes(needle),
      )
      .sort(libraryComparator(sort, plays));
  }, [catalog, filter, plays, library, query, sort]);
  const candidates = items.filter(
    ({ entry, game }) =>
      game &&
      !entry.statuses.includes("disliked") &&
      (!players ||
        (game.players &&
          game.players[0] > 0 &&
          game.players[0] <= Number(players) &&
          game.players[1] >= Number(players))) &&
      (!minutes ||
        (game.playtime &&
          game.playtime[1] > 0 &&
          game.playtime[1] <= Number(minutes))),
  );
  const pendingCount = items.filter(({ game }) => !game).length;
  const picked = candidates.find(({ entry }) => entry.gameId === pickedId);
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
      <PinnedGamesManager catalog={catalog} />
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
                {librarySorts.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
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

      <section
        className="border-line bg-surface mt-4 rounded-2xl border p-4"
        id="tonight"
        aria-label="Choose from your saved games"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-black">What hits the table tonight?</h2>
            <p className="text-muted text-sm">
              Pick from your current results. Games marked Not interested are
              excluded.
            </p>
          </div>
          <button
            type="button"
            disabled={!candidates.length}
            onClick={() => {
              const pool =
                candidates.length > 1
                  ? candidates.filter(({ entry }) => entry.gameId !== pickedId)
                  : candidates;
              setPickedId(
                pool[Math.floor(Math.random() * pool.length)]?.entry.gameId ??
                  null,
              );
            }}
            className="bg-brand focus-visible:outline-brand min-h-11 rounded-xl px-4 font-bold text-white focus-visible:outline-3 disabled:opacity-50"
          >
            {picked ? "Pick another game" : "Pick a game for me"}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <label className="grid gap-1 text-sm font-bold">
            Players
            <select
              value={players}
              onChange={(e) => {
                setPlayers(e.target.value);
                setPickedId(null);
              }}
              className="border-line bg-canvas min-h-11 rounded-xl border px-3"
            >
              <option value="">Any group size</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n} players
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Time available
            <select
              value={minutes}
              onChange={(e) => {
                setMinutes(e.target.value);
                setPickedId(null);
              }}
              className="border-line bg-canvas min-h-11 rounded-xl border px-3"
            >
              <option value="">Any length</option>
              {[30, 60, 90, 120, 180].map((n) => (
                <option key={n} value={n}>
                  Up to {n} min
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-muted mt-2 text-xs" role="status">
          {candidates.length} choices.{" "}
          {players || minutes
            ? "Only games with known matching details are included. Time uses the upper estimate."
            : "Games whose information has not loaded are excluded from the pick."}
        </p>
        {picked?.game && (
          <div className="mt-4" aria-live="polite">
            <p className="text-brand mb-2 text-sm font-bold">
              Selected game: {picked.game.title}
              {players ? ` - supports ${players} players` : ""}
              {minutes ? ` - up to ${minutes} minutes` : ""}
            </p>
            <GameCard locale={locale} game={picked.game} layout="list" />
            <button
              type="button"
              onClick={() => setPickedId(null)}
              className="text-muted mt-2 min-h-11 px-3 text-sm underline"
            >
              Dismiss pick
            </button>
          </div>
        )}
      </section>

      {activeShortlist.length > 0 && (
        <section
          aria-label="Tonight's shortlist"
          className="border-brand/20 bg-brand-soft/40 mt-4 rounded-3xl border p-4 sm:p-5"
        >
          <h2 className="font-black">
            Tonight&apos;s shortlist - {activeShortlist.length}/12
          </h2>
          <p className="text-muted text-sm">
            Saved in this browser for your account. This list is not shared on
            your profile.
          </p>
          <ul className="mt-4 flex snap-x gap-3 overflow-x-auto pb-3">
            {activeShortlist.map((id) => (
              <li
                key={id}
                className="border-line bg-surface flex w-36 shrink-0 snap-start flex-col rounded-2xl border p-2 shadow-xs"
              >
                <Link
                  className="text-brand focus-visible:outline-brand rounded-xl font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
                  href={`/${locale}/games/${id}`}
                >
                  <GameCover
                    game={catalog.get(id) ?? { title: `Game #${id}` }}
                    preferThumbnail
                    className="h-28 w-full"
                  />
                  <span className="mt-2 block min-h-11 px-1 text-sm leading-5">
                    {catalog.get(id)?.title ?? `Game #${id}`}
                  </span>
                </Link>
                <button
                  type="button"
                  className="text-muted hover:bg-canvas focus-visible:outline-brand mt-auto min-h-11 rounded-lg px-3 text-sm underline focus-visible:outline-3"
                  aria-label={`Remove ${catalog.get(id)?.title ?? `Game #${id}`} from shortlist`}
                  onClick={() =>
                    setShortlist(activeShortlist.filter((item) => item !== id))
                  }
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {pendingCount > 0 && (
        <div
          role="status"
          className="bg-accent-soft mt-4 rounded-xl p-4 text-sm"
        >
          {pendingCount} saved {pendingCount === 1 ? "game is" : "games are"}{" "}
          waiting for information. Your saved entries are still here.
          {query && " Title matching is not yet available for these entries."}
          <button
            type="button"
            onClick={() => setRetryNonce((n) => n + 1)}
            className="text-brand ml-2 min-h-11 px-2 font-bold underline"
          >
            Retry game information
          </button>
        </div>
      )}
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
            <div key={entry.gameId} className="min-w-0">
              {game ? (
                <GameCard locale={locale} game={game} layout={view} />
              ) : (
                <article className="border-line bg-surface rounded-2xl border p-5">
                  <h3 className="font-black">Game #{entry.gameId}</h3>
                  <p className="text-muted mt-2 text-sm">
                    Saved - Game information is not available yet
                  </p>
                  <Link
                    className="text-brand mt-3 inline-flex min-h-11 items-center font-bold underline"
                    href={`/${locale}/games/${entry.gameId}`}
                  >
                    Open game
                  </Link>
                </article>
              )}
              <button
                type="button"
                aria-pressed={activeShortlist.includes(entry.gameId)}
                disabled={
                  !accountId ||
                  (!activeShortlist.includes(entry.gameId) &&
                    activeShortlist.length >= 12)
                }
                onClick={() =>
                  setShortlist(
                    activeShortlist.includes(entry.gameId)
                      ? activeShortlist.filter((id) => id !== entry.gameId)
                      : [...activeShortlist, entry.gameId],
                  )
                }
                className="text-brand min-h-11 px-2 text-sm font-bold underline disabled:opacity-50"
              >
                {activeShortlist.includes(entry.gameId)
                  ? "Remove from tonight"
                  : "Add to tonight"}
              </button>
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
        <div className="border-strong bg-surface/50 mt-4 rounded-3xl border border-dashed px-5 py-7 text-center">
          <EmptyShelfArt />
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
