"use client";

import {
  CalendarDays,
  Clock3,
  Dices,
  Medal,
  Pencil,
  Plus,
  Shapes,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DeletePlayDialog } from "@/components/delete-play-dialog";
import { GameCover } from "@/components/game-cover";
import { StatCard } from "@/components/stat-card";
import { formatDate, formatDuration, formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import { calculatePlayStatistics } from "@/modules/plays/statistics";

export function HistoryClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { plays } = useDemoStore();
  const [visibleCount, setVisibleCount] = useState(20);
  const catalog = useCatalogGames(plays.map((play) => play.gameId));
  const statistics = calculatePlayStatistics(plays, catalog);

  return (
    <>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label={m.dashboard.totalPlays}
          value={formatNumber(statistics.totalPlays, locale)}
          icon={Dices}
        />
        <StatCard
          label={m.dashboard.uniqueGames}
          value={formatNumber(statistics.uniqueGames, locale)}
          icon={CalendarDays}
        />
        <div className="col-span-2 sm:col-span-1">
          <StatCard
            label={m.dashboard.totalTime}
            value={formatDuration(statistics.totalDurationMinutes, locale)}
            icon={Clock3}
            hint={m.dashboard.durationCaveat}
          />
        </div>
      </div>

      {plays.length > 0 && (
        <section
          aria-label={m.profile.preferredStyle}
          className="mt-4 grid gap-3 sm:grid-cols-3"
        >
          <StatCard
            label={m.dashboard.mostPlayed}
            value={
              statistics.mostPlayedGameId
                ? (catalog.get(statistics.mostPlayedGameId)?.title ??
                  m.common.states.notAvailable)
                : m.common.states.notAvailable
            }
            icon={Trophy}
          />
          <StatCard
            label={m.dashboard.topCategory}
            value={statistics.topCategory ?? m.common.states.notAvailable}
            icon={Shapes}
          />
          <StatCard
            label={m.dashboard.topMechanic}
            value={statistics.topMechanic ?? m.common.states.notAvailable}
            icon={Medal}
          />
        </section>
      )}

      {plays.length > 0 ? (
        <div className="mt-8 grid gap-3">
          {plays.slice(0, visibleCount).map((play) => {
            const game = catalog.get(play.gameId);
            if (!game) return null;
            return (
              <article
                key={play.id}
                className="border-line bg-surface grid grid-cols-[4.5rem_1fr] gap-4 rounded-2xl border p-3 shadow-xs sm:grid-cols-[5.5rem_1fr_auto] sm:items-center sm:p-4"
              >
                <Link
                  href={localizedPath(locale, `/games/${game.bggId}`)}
                  className="focus-visible:outline-brand rounded-xl focus-visible:outline-3 focus-visible:outline-offset-2"
                  aria-label={`${m.common.actions.view}: ${game.title}`}
                >
                  <GameCover game={game} className="rounded-xl" />
                </Link>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-black sm:text-xl">
                    {game.title}
                  </h2>
                  <p className="text-muted mt-0.5 text-sm font-semibold">
                    {formatDate(play.playedOn, locale)}
                  </p>
                  <div className="text-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {play.durationMinutes && (
                      <span>
                        {formatDuration(play.durationMinutes, locale)}
                      </span>
                    )}
                    {play.playerCount && (
                      <span>
                        {play.playerCount} players
                      </span>
                    )}
                    {play.result && (
                      <span className="truncate">{play.result}</span>
                    )}
                  </div>
                </div>
                <div className="col-span-2 flex flex-wrap justify-end gap-1 sm:col-span-1">
                  <Link
                    href={localizedPath(locale, `/plays/${play.id}/edit`)}
                    className="text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
                  >
                    <Pencil aria-hidden="true" className="size-4" />
                    {m.common.actions.edit}
                  </Link>
                  <DeletePlayDialog
                    locale={locale}
                    playId={play.id}
                    gameTitle={game.title}
                  />
                </div>
              </article>
            );
          })}
          {visibleCount < plays.length && (
            <div className="pt-3 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((current) => current + 20)}
                className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl border px-5 font-bold focus-visible:outline-3"
              >
                {m.common.actions.loadMore}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="border-strong bg-surface/50 mt-8 rounded-3xl border border-dashed px-5 py-14 text-center">
          <h2 className="text-2xl font-black">{m.play.emptyTitle}</h2>
          <p className="text-muted mx-auto mt-2 max-w-md leading-7">
            {m.play.emptyDescription}
          </p>
          <Link
            href={localizedPath(locale, "/plays/new")}
            className="bg-brand mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-white"
          >
            <Plus aria-hidden="true" className="size-4" />
            {m.play.emptyCta}
          </Link>
        </div>
      )}
    </>
  );
}
