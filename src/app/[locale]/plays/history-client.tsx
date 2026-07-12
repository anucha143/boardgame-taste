"use client";

import { CalendarDays, Clock3, Dices, Plus } from "lucide-react";
import Link from "next/link";

import { DeletePlayDialog } from "@/components/delete-play-dialog";
import { GameCover } from "@/components/game-cover";
import { StatCard } from "@/components/stat-card";
import { formatDate, formatDuration, formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { getDemoGame } from "@/modules/demo/data";
import { useDemoStore } from "@/modules/demo/store";

export function HistoryClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { plays } = useDemoStore();
  const totalMinutes = plays.reduce((sum, play) => sum + (play.durationMinutes ?? 0), 0);
  const uniqueGames = new Set(plays.map((play) => play.gameId)).size;

  return (
    <>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label={m.dashboard.totalPlays} value={formatNumber(plays.length, locale)} icon={Dices} />
        <StatCard label={m.dashboard.uniqueGames} value={formatNumber(uniqueGames, locale)} icon={CalendarDays} />
        <div className="col-span-2 sm:col-span-1">
          <StatCard label={m.dashboard.totalTime} value={formatDuration(totalMinutes, locale)} icon={Clock3} hint={m.dashboard.durationCaveat} />
        </div>
      </div>

      {plays.length > 0 ? (
        <div className="mt-8 grid gap-3">
          {plays.map((play) => {
            const game = getDemoGame(play.gameId);
            if (!game) return null;
            return (
              <article key={play.id} className="grid grid-cols-[4.5rem_1fr] gap-4 rounded-2xl border border-line bg-surface p-3 shadow-xs sm:grid-cols-[5.5rem_1fr_auto] sm:items-center sm:p-4">
                <Link href={localizedPath(locale, `/games/${game.bggId}`)} className="rounded-xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
                  <GameCover game={game} className="rounded-xl" />
                </Link>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-black sm:text-xl">{game.title}</h2>
                  <p className="mt-0.5 text-sm font-semibold text-muted">{formatDate(play.playedOn, locale)}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                    {play.durationMinutes && <span>{formatDuration(play.durationMinutes, locale)}</span>}
                    {play.playerCount && <span>{play.playerCount} {locale === "th" ? "คน" : "players"}</span>}
                    {play.result && <span className="truncate">{play.result}</span>}
                  </div>
                </div>
                <div className="col-span-2 flex justify-end sm:col-span-1">
                  <DeletePlayDialog locale={locale} playId={play.id} gameTitle={game.title} />
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed border-strong bg-surface/50 px-5 py-14 text-center">
          <h2 className="text-2xl font-black">{m.play.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md leading-7 text-muted">{m.play.emptyDescription}</p>
          <Link href={localizedPath(locale, "/plays/new")} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 font-bold text-white">
            <Plus aria-hidden="true" className="size-4" />
            {m.play.emptyCta}
          </Link>
        </div>
      )}
    </>
  );
}
