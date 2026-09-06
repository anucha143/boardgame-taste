import { ArrowRight, Clock3, UsersRound } from "lucide-react";
import Link from "next/link";

import { GameCover } from "@/components/game-cover";
import { GameStatusPicker } from "@/components/game-status-picker";
import { ComplexityBadge } from "@/components/complexity-badge";
import { formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
interface GameCardGame {
  bggId: number;
  title: string;
  year: number | null;
  players?: readonly [number, number];
  playtime?: readonly [number, number];
  bggRating?: number | null;
  complexity?: number | null;
  description?: string | null;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  categories?: readonly string[];
  mechanics?: readonly string[];
  detailAvailable?: boolean;
  cover?: { background: string; foreground: string };
}

export function GameCard({
  locale,
  game,
  layout = "grid",
}: {
  locale: Locale;
  game: GameCardGame;
  layout?: "grid" | "list";
}) {
  const m = getMessages(locale);
  const detailsHref = localizedPath(locale, `/games/${game.bggId}`);

  if (layout === "list") {
    return (
      <article className="border-line bg-surface grid grid-cols-[5.25rem_1fr] gap-4 rounded-2xl border p-3 shadow-xs sm:grid-cols-[6.5rem_1fr_auto] sm:items-center sm:gap-5 sm:p-4">
        <Link
          href={detailsHref}
          prefetch={game.detailAvailable === false ? false : undefined}
          className="focus-visible:outline-brand rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-3"
          aria-label={`${m.common.actions.view} ${game.title}`}
        >
          <GameCover game={game} />
        </Link>
        <div className="min-w-0 self-center">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-muted text-xs font-bold">{game.year ?? "BGG"}</p>
            {game.detailAvailable === false && (
              <span className="bg-warning-soft text-warning-ink rounded-full px-2 py-0.5 text-[0.68rem] font-black tracking-wide uppercase">
                {m.search.detailsLoading}
              </span>
            )}
          </div>
          <h2 className="mt-0.5 text-xl font-black tracking-[-0.03em] sm:text-2xl">
            <Link
              href={detailsHref}
              prefetch={game.detailAvailable === false ? false : undefined}
              className="hover:text-brand focus-visible:outline-brand rounded focus-visible:outline-3"
            >
              {game.title}
            </Link>
          </h2>
          <div className="text-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
            {game.players && (
              <span className="inline-flex items-center gap-1.5">
                <UsersRound aria-hidden="true" className="size-4" />
                {game.players[0]}–{game.players[1]}
              </span>
            )}
            {game.playtime && (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 aria-hidden="true" className="size-4" />
                {game.playtime[0]}–{game.playtime[1]} min
              </span>
            )}
            {game.bggRating != null && (
              <span>
                BGG{" "}
                {formatNumber(game.bggRating, locale, {
                  maximumFractionDigits: 1,
                })}
              </span>
            )}
            {game.complexity != null && (
              <ComplexityBadge
                value={game.complexity}
                locale={locale}
                compact
              />
            )}
          </div>
          {game.categories && game.categories.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {game.categories.slice(0, 3).map((category) => (
                <span
                  key={category}
                  className="bg-brand-soft text-brand-ink rounded-full px-2.5 py-1 text-xs font-bold"
                >
                  {category}
                </span>
              ))}
            </div>
          )}
          {game.description && (
            <p className="text-muted mt-2 line-clamp-2 max-w-2xl text-sm leading-6">
              {game.description}
            </p>
          )}
        </div>
        <div className="col-span-2 grid gap-2 sm:col-span-1 sm:w-64">
          <Link
            href={detailsHref}
            prefetch={game.detailAvailable === false ? false : undefined}
            className="border-line bg-canvas hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            {m.game.viewGame}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <GameStatusPicker locale={locale} gameId={game.bggId} />
        </div>
      </article>
    );
  }

  return (
    <article className="group border-line bg-surface hover:shadow-card rounded-3xl border p-3 shadow-xs transition-[transform,box-shadow] hover:-translate-y-1 motion-reduce:transform-none">
      <Link
        href={detailsHref}
        prefetch={game.detailAvailable === false ? false : undefined}
        className="focus-visible:outline-brand block rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-3"
        aria-label={`${m.common.actions.view} ${game.title}`}
      >
        <GameCover game={game} />
      </Link>
      <div className="px-1 pt-4 pb-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-muted text-xs font-bold">{game.year ?? "BGG"}</p>
          {game.detailAvailable === false && (
            <span className="bg-warning-soft text-warning-ink rounded-full px-2 py-0.5 text-[0.68rem] font-black tracking-wide uppercase">
              {m.search.detailsLoading}
            </span>
          )}
        </div>
        <h3 className="mt-0.5 truncate text-xl font-black tracking-[-0.03em]">
          <Link
            href={detailsHref}
            prefetch={game.detailAvailable === false ? false : undefined}
            className="hover:text-brand focus-visible:outline-brand rounded focus-visible:outline-3"
          >
            {game.title}
          </Link>
        </h3>
        {(game.players || game.playtime) && (
          <div className="text-muted mt-2 flex items-center gap-3 text-xs font-semibold">
            {game.players && (
              <span>
                {game.players[0]}–{game.players[1]} players
              </span>
            )}
            {game.playtime && (
              <span>
                {game.playtime[0]}–{game.playtime[1]} min
              </span>
            )}
          </div>
        )}
        {game.categories && game.categories.length > 0 && (
          <p className="text-muted mt-2 truncate text-xs font-semibold">
            {game.categories.slice(0, 2).join(" · ")}
          </p>
        )}
        <div className="mt-4 grid gap-2">
          <Link
            href={detailsHref}
            prefetch={game.detailAvailable === false ? false : undefined}
            className="border-line bg-canvas hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            {m.game.viewGame}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <GameStatusPicker locale={locale} gameId={game.bggId} />
        </div>
      </div>
    </article>
  );
}
