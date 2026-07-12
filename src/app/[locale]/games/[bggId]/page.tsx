import {
  ArrowLeft,
  Clock3,
  Gauge,
  Star,
  UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BggAttribution } from "@/components/bgg-attribution";
import { GameCover } from "@/components/game-cover";
import { MemberShell } from "@/components/member-shell";
import { formatNumber } from "@/i18n/format";
import { getMessages, isLocale, localizedPath } from "@/i18n";
import { getDemoGame } from "@/modules/demo/data";

import { GameActions } from "./game-actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; bggId: string }>;
}): Promise<Metadata> {
  const { locale, bggId } = await params;
  if (!isLocale(locale)) return {};
  const game = getDemoGame(Number(bggId));
  return game ? { title: game.title, description: game.description } : {};
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ locale: string; bggId: string }>;
}) {
  const { locale, bggId } = await params;
  if (!isLocale(locale)) notFound();
  const game = getDemoGame(Number(bggId));
  if (!game) notFound();
  const m = getMessages(locale);

  return (
    <MemberShell locale={locale}>
      <main id="main-content" className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <Link
          href={localizedPath(locale, "/discover")}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-bold text-muted hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {m.game.backToResults}
        </Link>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(15rem,22rem)_1fr_21rem] lg:items-start">
          <GameCover game={game} priorityTitle className="mx-auto w-full max-w-sm lg:sticky lg:top-24" />

          <div className="min-w-0">
            <p className="text-sm font-bold text-brand">
              {game.type === "boardgame" ? m.game.baseGame : m.game.expansion} · {game.year}
            </p>
            <h1 className="mt-2 text-balance text-5xl font-black tracking-[-0.06em] sm:text-6xl">
              {game.title}
            </h1>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-surface-strong px-3.5 text-sm font-bold text-muted">
                <UsersRound aria-hidden="true" className="size-4" />
                {game.players[0]}–{game.players[1]}
              </span>
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-surface-strong px-3.5 text-sm font-bold text-muted">
                <Clock3 aria-hidden="true" className="size-4" />
                {game.playtime[0]}–{game.playtime[1]} {locale === "th" ? "นาที" : "min"}
              </span>
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-surface-strong px-3.5 text-sm font-bold text-muted">
                <Gauge aria-hidden="true" className="size-4" />
                {m.game.complexity} {formatNumber(game.complexity, locale, { maximumFractionDigits: 1 })} / 5
              </span>
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-accent-soft px-3.5 text-sm font-bold text-accent">
                <Star aria-hidden="true" className="size-4" fill="currentColor" />
                BGG {formatNumber(game.bggRating, locale, { maximumFractionDigits: 1 })}
              </span>
            </div>

            <section className="mt-9 border-t border-line pt-8">
              <h2 className="text-2xl font-black tracking-[-0.03em]">{m.game.detailsTitle}</h2>
              <p className="mt-4 text-pretty text-base leading-8 text-muted sm:text-lg">
                {game.description}
              </p>
            </section>

            <div className="mt-8 grid gap-6 border-t border-line pt-8 sm:grid-cols-2">
              <section>
                <h2 className="font-black">{m.game.categories}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {game.categories.map((item) => (
                    <li key={item} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-muted">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h2 className="font-black">{m.game.mechanics}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {game.mechanics.map((item) => (
                    <li key={item} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-muted">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="mt-8 rounded-2xl border border-line bg-surface px-4 py-3">
              <p className="text-xs font-bold text-muted">{m.common.dataSource.bgg}</p>
              <BggAttribution locale={locale} bggId={game.bggId} />
            </div>
          </div>

          <div className="lg:sticky lg:top-24">
            <GameActions locale={locale} gameId={game.bggId} />
            <Link
              href={`${localizedPath(locale, "/plays/new")}?game=${game.bggId}` as never}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-ink px-5 font-bold text-canvas hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {m.game.logPlay}
            </Link>
          </div>
        </div>
      </main>
    </MemberShell>
  );
}
