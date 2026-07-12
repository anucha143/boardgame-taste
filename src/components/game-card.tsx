import { Clock3, UsersRound } from "lucide-react";
import Link from "next/link";

import { GameCover } from "@/components/game-cover";
import { StatusButton } from "@/components/status-button";
import { formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import type { DemoGame } from "@/modules/demo/types";

export function GameCard({
  locale,
  game,
  layout = "grid",
}: {
  locale: Locale;
  game: DemoGame;
  layout?: "grid" | "list";
}) {
  const m = getMessages(locale);
  const detailsHref = localizedPath(locale, `/games/${game.bggId}`);

  if (layout === "list") {
    return (
      <article className="grid grid-cols-[5.25rem_1fr] gap-4 rounded-2xl border border-line bg-surface p-3 shadow-xs sm:grid-cols-[6.5rem_1fr_auto] sm:items-center sm:gap-5 sm:p-4">
        <Link
          href={detailsHref}
          className="rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-brand"
          aria-label={`${m.common.actions.view} ${game.title}`}
        >
          <GameCover game={game} />
        </Link>
        <div className="min-w-0 self-center">
          <p className="text-xs font-bold text-muted">{game.year}</p>
          <h2 className="mt-0.5 text-xl font-black tracking-[-0.03em] sm:text-2xl">
            <Link
              href={detailsHref}
              className="rounded hover:text-brand focus-visible:outline-3 focus-visible:outline-brand"
            >
              {game.title}
            </Link>
          </h2>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              <UsersRound aria-hidden="true" className="size-4" />
              {game.players[0]}–{game.players[1]}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 aria-hidden="true" className="size-4" />
              {game.playtime[0]}–{game.playtime[1]} {locale === "th" ? "นาที" : "min"}
            </span>
            <span>
              BGG {formatNumber(game.bggRating, locale, { maximumFractionDigits: 1 })}
            </span>
          </div>
          <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-6 text-muted">
            {game.description}
          </p>
        </div>
        <div className="col-span-2 flex items-center justify-end sm:col-span-1">
          <StatusButton locale={locale} gameId={game.bggId} />
        </div>
      </article>
    );
  }

  return (
    <article className="group rounded-3xl border border-line bg-surface p-3 shadow-xs transition-all hover:-translate-y-1 hover:shadow-card motion-reduce:transform-none">
      <Link
        href={detailsHref}
        className="block rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-brand"
      >
        <GameCover game={game} />
      </Link>
      <div className="px-1 pb-1 pt-4">
        <p className="text-xs font-bold text-muted">{game.year}</p>
        <h3 className="mt-0.5 truncate text-xl font-black tracking-[-0.03em]">
          <Link
            href={detailsHref}
            className="rounded hover:text-brand focus-visible:outline-3 focus-visible:outline-brand"
          >
            {game.title}
          </Link>
        </h3>
        <div className="mt-2 flex items-center gap-3 text-xs font-semibold text-muted">
          <span>{game.players[0]}–{game.players[1]} players</span>
          <span>{game.playtime[0]}–{game.playtime[1]} min</span>
        </div>
        <div className="mt-4">
          <StatusButton locale={locale} gameId={game.bggId} />
        </div>
      </div>
    </article>
  );
}
