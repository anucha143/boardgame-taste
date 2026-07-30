"use client";

import { Clock3, UsersRound } from "lucide-react";
import Link from "next/link";

import { GameCover } from "@/components/game-cover";
import { formatDuration, formatRelativeDate } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import type { DemoPlay } from "@/modules/demo/types";

export function PlayRow({ locale, play }: { locale: Locale; play: DemoPlay }) {
  const game = useCatalogGames([play.gameId]).get(play.gameId);
  if (!game) return null;
  const m = getMessages(locale);
  return (
    <article className="border-line bg-surface grid grid-cols-[3.8rem_1fr] items-center gap-3 rounded-2xl border p-3 shadow-xs sm:grid-cols-[4.5rem_1fr_auto] sm:gap-4">
      <Link
        href={localizedPath(locale, `/games/${game.bggId}`)}
        className="focus-visible:outline-brand rounded-xl focus-visible:outline-3 focus-visible:outline-offset-2"
        aria-label={`${m.common.actions.view}: ${game.title}`}
      >
        <GameCover game={game} className="rounded-xl" />
      </Link>
      <div className="min-w-0">
        <h3 className="truncate font-black">
          <Link
            href={localizedPath(locale, `/games/${game.bggId}`)}
            className="hover:text-brand focus-visible:outline-brand rounded focus-visible:outline-3"
          >
            {game.title}
          </Link>
        </h3>
        <p className="text-muted mt-0.5 text-sm">
          {formatRelativeDate(play.playedOn, locale)}
        </p>
        <div className="text-muted mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold sm:hidden">
          {play.durationMinutes && (
            <span>{formatDuration(play.durationMinutes, locale)}</span>
          )}
          {play.playerCount && (
            <span>
              {play.playerCount} players
            </span>
          )}
        </div>
      </div>
      <div className="text-muted col-span-2 hidden min-w-0 flex-wrap items-center justify-end gap-4 text-sm font-semibold sm:col-span-1 sm:flex">
        {play.durationMinutes && (
          <span className="inline-flex items-center gap-1.5">
            <Clock3 aria-hidden="true" className="size-4" />
            {formatDuration(play.durationMinutes, locale)}
          </span>
        )}
        {play.playerCount && (
          <span className="inline-flex items-center gap-1.5">
            <UsersRound aria-hidden="true" className="size-4" />
            {play.playerCount}
          </span>
        )}
        <Link
          href={`${localizedPath(locale, "/plays")}?focus=${play.id}` as never}
          className="text-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 content-center rounded-xl px-3 focus-visible:outline-3"
        >
          {m.common.actions.view}
        </Link>
      </div>
    </article>
  );
}
