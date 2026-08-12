"use client";

import {
  ArrowRight,
  BookOpenCheck,
  Grid2X2,
  LibraryBig,
  List,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tags,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { GameCard } from "@/components/game-card";
import { StatusButton } from "@/components/status-button";
import { getMessages, type Locale } from "@/i18n";
import { localizedPath } from "@/i18n";
import { formatDate } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import type { GameStatus } from "@/modules/demo/types";

type Filter = "all" | GameStatus;
type Sort = "recent" | "played" | "name" | "rating";

export function LibraryClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { library, plays, profile, updateLibraryEntry } = useDemoStore();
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
  const pinnedCount = library.filter((entry) => entry.pinned).length;
  const ownedCount = library.filter((entry) =>
    entry.statuses.includes("owned"),
  ).length;
  const collectionShareReady =
    profile.visibility !== "private" && profile.showLibrary;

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
      <section className="border-line bg-surface mt-8 rounded-3xl border p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-brand flex items-center gap-2 text-xs font-black tracking-[0.14em] uppercase">
              <Sparkles aria-hidden="true" className="size-4" />
              {m.library.guideEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-[-0.035em] sm:text-3xl">
              {m.library.guideTitle}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={localizedPath(locale, "/discover")}
              className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              {m.library.addGames}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href={localizedPath(locale, "/profile")}
              className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3"
            >
              <BookOpenCheck aria-hidden="true" className="size-4" />
              {m.library.previewProfile}
            </Link>
            <Link
              href={localizedPath(
                locale,
                collectionShareReady
                  ? `/u/${profile.username}/collection`
                  : "/settings?section=privacy",
              )}
              className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3"
            >
              <Share2 aria-hidden="true" className="size-4" />
              {collectionShareReady
                ? m.library.shareOwned
                : m.library.setupOwned}
              {ownedCount > 0 && (
                <span className="bg-brand-soft text-brand-ink rounded-full px-2 py-0.5 text-xs">
                  {ownedCount}
                </span>
              )}
            </Link>
          </div>
        </div>
        {!collectionShareReady && (
          <div className="bg-warning-soft text-warning-ink mt-4 flex flex-col gap-2 rounded-2xl px-4 py-3 text-sm font-semibold sm:flex-row sm:items-center sm:justify-between">
            <p className="leading-6">{m.library.collectionShareHidden}</p>
            <Link
              href={localizedPath(locale, "/settings?section=privacy")}
              className="focus-visible:outline-brand shrink-0 underline decoration-2 underline-offset-4 focus-visible:outline-3"
            >
              {m.library.collectionPrivacy}
            </Link>
          </div>
        )}
        <ol className="mt-6 grid gap-3 lg:grid-cols-3">
          <GuideStep
            icon={LibraryBig}
            number={1}
            title={m.library.guideAddTitle}
            description={m.library.guideAddDescription}
          />
          <GuideStep
            icon={Tags}
            number={2}
            title={m.library.guideOrganizeTitle}
            description={m.library.guideOrganizeDescription}
          />
          <GuideStep
            icon={Star}
            number={3}
            title={m.library.guideProfileTitle}
            description={m.library.guideProfileDescription}
          />
        </ol>
      </section>

      <div className="border-line bg-surface mt-8 rounded-3xl border p-4 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="relative block min-w-0 sm:col-span-2">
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
          <div
            className="flex flex-wrap gap-2 sm:col-span-2"
            role="group"
            aria-label={m.library.filterLabel}
          >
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
                  "focus-visible:outline-brand min-h-11 rounded-xl border px-3 text-sm font-bold focus-visible:outline-3",
                  filter === item.key
                    ? "border-brand bg-brand-soft text-brand-ink"
                    : "border-line bg-canvas text-muted hover:text-ink",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <label className="border-line bg-canvas text-muted flex min-h-11 w-fit items-center gap-2 rounded-xl border px-3 text-sm font-bold">
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            <span className="sr-only">{m.library.sortLabel}</span>
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as Sort);
                setVisibleCount(24);
              }}
              className="text-ink bg-transparent outline-none"
            >
              <option value="recent">{m.library.sortRecentlyAdded}</option>
              <option value="played">{m.library.sortRecentlyPlayed}</option>
              <option value="name">{m.library.sortName}</option>
              <option value="rating">{m.library.sortPersonalRating}</option>
            </select>
          </label>
          <div
            className="border-line bg-canvas hidden w-fit rounded-xl border p-1 sm:flex"
            role="group"
            aria-label="View"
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
              <GameCard
                locale={locale}
                game={game!}
                layout={view}
                showStatusAction={false}
              />
              <div className="border-line bg-surface mt-2 flex flex-wrap items-center gap-2 rounded-2xl border p-2.5">
                <StatusButton
                  locale={locale}
                  gameId={game!.bggId}
                  status="owned"
                />
                <button
                  type="button"
                  disabled={!entry.pinned && pinnedCount >= 6}
                  aria-pressed={Boolean(entry.pinned)}
                  onClick={() =>
                    updateLibraryEntry(entry.gameId, {
                      pinned: !entry.pinned,
                    })
                  }
                  className={cn(
                    "focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-bold focus-visible:outline-3 disabled:cursor-not-allowed disabled:opacity-55",
                    entry.pinned
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line hover:border-accent hover:bg-accent-soft",
                  )}
                  title={
                    !entry.pinned && pinnedCount >= 6
                      ? m.library.featureLimitReached
                      : undefined
                  }
                >
                  <Star
                    aria-hidden="true"
                    className="size-4"
                    fill={entry.pinned ? "currentColor" : "none"}
                  />
                  {entry.pinned
                    ? m.library.featuredGame
                    : m.library.featureGame}
                </button>
                <Link
                  href={localizedPath(locale, `/games/${game!.bggId}`)}
                  className="text-brand hover:bg-brand-soft focus-visible:outline-brand ml-auto inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
                >
                  {m.library.manageGame}
                </Link>
              </div>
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

function GuideStep({
  icon: Icon,
  number,
  title,
  description,
}: {
  icon: typeof LibraryBig;
  number: number;
  title: string;
  description: string;
}) {
  return (
    <li className="bg-canvas border-line rounded-2xl border p-4">
      <div className="flex items-center gap-3">
        <span className="bg-brand-soft text-brand grid size-10 place-items-center rounded-xl">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <span className="text-muted text-xs font-black tracking-[0.12em] uppercase">
          Step {number}
        </span>
      </div>
      <h3 className="mt-3 font-black">{title}</h3>
      <p className="text-muted mt-1 text-sm leading-6">{description}</p>
    </li>
  );
}
