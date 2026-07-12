"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { BggAttribution } from "@/components/bgg-attribution";
import { GameCard } from "@/components/game-card";
import { getMessages, type Locale } from "@/i18n";
import { DEMO_GAMES } from "@/modules/demo/data";

export function DiscoverClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const [query, setQuery] = useState("");
  const [players, setPlayers] = useState("any");
  const [duration, setDuration] = useState("any");
  const deferredQuery = useDeferredValue(query.trim());

  const results = useMemo(() => {
    if (deferredQuery.length < 2) return [];
    const needle = deferredQuery.toLocaleLowerCase();
    return DEMO_GAMES.filter((game) => {
      const matchesQuery =
        game.title.toLocaleLowerCase().includes(needle) ||
        game.categories.some((item) => item.toLocaleLowerCase().includes(needle)) ||
        game.mechanics.some((item) => item.toLocaleLowerCase().includes(needle));
      const playerCount = Number(players);
      const matchesPlayers =
        players === "any" ||
        (game.players[0] <= playerCount && game.players[1] >= playerCount);
      const maxDuration = Number(duration);
      const matchesDuration =
        duration === "any" || game.playtime[0] <= maxDuration;
      return matchesQuery && matchesPlayers && matchesDuration;
    });
  }, [deferredQuery, duration, players]);

  const hasFilters = players !== "any" || duration !== "any";
  const countMessage =
    results.length === 1
      ? m.search.resultCountOne
      : m.search.resultCountOther.replace("{count}", String(results.length));

  function clearFilters() {
    setPlayers("any");
    setDuration("any");
  }

  return (
    <>
      <div className="mt-8 rounded-3xl border border-line bg-surface p-4 shadow-xs sm:p-6">
        <label htmlFor="game-search" className="block text-sm font-bold text-ink">
          {m.search.label}
        </label>
        <div className="relative mt-2">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted"
          />
          <input
            id="game-search"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={m.search.placeholder}
            className="min-h-14 w-full rounded-2xl border border-strong bg-canvas pl-12 pr-12 text-base text-ink outline-none transition-colors placeholder:text-subtle focus:border-brand focus:ring-3 focus:ring-brand/18"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-1.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
              aria-label={m.common.actions.clear}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="grid gap-1.5 text-sm font-bold text-muted">
            {m.search.playersFilter}
            <select
              value={players}
              onChange={(event) => setPlayers(event.target.value)}
              className="min-h-11 min-w-36 rounded-xl border border-line bg-canvas px-3 text-ink outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
            >
              <option value="any">{m.library.allGames}</option>
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <option value={count} key={count}>
                  {count} {locale === "th" ? "คน" : count === 1 ? "player" : "players"}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-bold text-muted">
            {m.search.timeFilter}
            <select
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              className="min-h-11 min-w-40 rounded-xl border border-line bg-canvas px-3 text-ink outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
            >
              <option value="any">{m.library.allGames}</option>
              {[30, 45, 60, 90].map((minutes) => (
                <option value={minutes} key={minutes}>
                  ≤ {minutes} {locale === "th" ? "นาที" : "min"}
                </option>
              ))}
            </select>
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand"
            >
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {m.common.actions.clearAll}
            </button>
          )}
        </div>
      </div>

      <div className="mt-8" aria-live="polite" aria-atomic="true">
        {query.trim().length === 0 ? (
          <div className="rounded-3xl border border-dashed border-strong bg-surface/50 px-5 py-14 text-center">
            <span className="mx-auto grid size-13 place-items-center rounded-2xl bg-brand-soft text-brand">
              <Search aria-hidden="true" className="size-6" />
            </span>
            <h2 className="mt-5 text-2xl font-black tracking-[-0.03em]">
              {m.search.initialTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-pretty leading-7 text-muted">
              {m.search.initialDescription}
            </p>
          </div>
        ) : query.trim().length < 2 ? (
          <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm font-semibold text-warning-ink">
            {m.search.minCharacters.replace("{min}", "2")}
          </p>
        ) : results.length > 0 ? (
          <>
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-lg font-black">{countMessage}</h2>
              <BggAttribution locale={locale} compact />
            </div>
            <div className="grid gap-3">
              {results.map((game) => (
                <GameCard key={game.bggId} locale={locale} game={game} layout="list" />
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-3xl border border-line bg-surface px-5 py-14 text-center">
            <h2 className="text-2xl font-black tracking-[-0.03em]">
              {m.search.noResultsTitle.replace("{query}", query.trim())}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-pretty leading-7 text-muted">
              {m.search.noResultsDescription}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-brand px-4 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
