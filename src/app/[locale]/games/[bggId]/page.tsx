import { ArrowLeft, Clock3, Star, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BggAttribution } from "@/components/bgg-attribution";
import { CatalogFreshness } from "@/components/catalog-freshness";
import { ComplexityBadge } from "@/components/complexity-badge";
import { GameCover } from "@/components/game-cover";
import { GameViewTracker } from "@/components/game-view-tracker";
import { MemberShell } from "@/components/member-shell";
import { getMessages, isLocale, localizedPath } from "@/i18n";
import { formatNumber } from "@/i18n/format";
import { logger } from "@/lib/logger";
import {
  BggGameNotFoundError,
  getCatalogErrorTelemetry,
} from "@/modules/catalog/errors";
import { getCatalogService } from "@/modules/catalog/runtime.server";

import { GameActions } from "./game-actions";

const loadGame = cache(async (bggId: number) => {
  const startedAt = performance.now();
  const requestId =
    (await headers()).get("x-request-id") ?? crypto.randomUUID();
  try {
    const result = await getCatalogService().getGame({ bggId });
    logger.info("catalog.game.completed", {
      requestId,
      route: "/[locale]/games/[bggId]",
      durationMs: Math.round(performance.now() - startedAt),
      cache: result.cache,
    });
    return result;
  } catch (error) {
    logger.error("catalog.game.failed", {
      requestId,
      route: "/[locale]/games/[bggId]",
      durationMs: Math.round(performance.now() - startedAt),
      ...getCatalogErrorTelemetry(error),
    });
    throw error;
  }
});

function parseBggId(value: string) {
  return /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; bggId: string }>;
}): Promise<Metadata> {
  const { locale, bggId: rawId } = await params;
  const bggId = parseBggId(rawId);
  if (!isLocale(locale) || !bggId) return {};
  try {
    const { data: game } = await loadGame(bggId);
    return {
      title: game.primaryName,
      description: game.description ?? undefined,
    };
  } catch {
    return {};
  }
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ locale: string; bggId: string }>;
}) {
  const { locale, bggId: rawId } = await params;
  const bggId = parseBggId(rawId);
  if (!isLocale(locale) || !bggId) notFound();

  let catalogResult;
  try {
    catalogResult = await loadGame(bggId);
  } catch (error) {
    if (error instanceof BggGameNotFoundError) notFound();
    throw error;
  }
  const { data: game, cache: cacheStatus, fetchedAt } = catalogResult;
  const m = getMessages(locale);
  const players =
    game.minPlayers != null && game.maxPlayers != null
      ? ([game.minPlayers, game.maxPlayers] as const)
      : undefined;
  const playtime =
    game.minPlaytimeMinutes != null && game.maxPlaytimeMinutes != null
      ? ([game.minPlaytimeMinutes, game.maxPlaytimeMinutes] as const)
      : undefined;

  return (
    <MemberShell locale={locale}>
      <GameViewTracker gameId={game.bggId} />
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8"
      >
        <Link
          href={localizedPath(locale, "/discover")}
          className="text-muted hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-bold focus-visible:outline-3"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {m.game.backToResults}
        </Link>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(15rem,22rem)_1fr_21rem] lg:items-start">
          <GameCover
            game={{
              title: game.primaryName,
              year: game.yearPublished,
              imageUrl: game.imageUrl,
              thumbnailUrl: game.thumbnailUrl,
              players,
            }}
            priorityTitle
            className="mx-auto w-full max-w-sm lg:sticky lg:top-24"
          />

          <div className="min-w-0">
            <p className="text-brand text-sm font-bold">
              {game.type === "boardgame" ? m.game.baseGame : m.game.expansion}
              {game.yearPublished ? ` · ${game.yearPublished}` : ""}
            </p>
            <h1 className="mt-2 text-5xl font-black tracking-[-0.06em] text-balance sm:text-6xl">
              {game.primaryName}
            </h1>
            <div className="mt-4 max-w-xl">
              <CatalogFreshness
                cache={cacheStatus}
                fetchedAt={fetchedAt}
                locale={locale}
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {players && (
                <span className="bg-surface-strong text-muted inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-bold">
                  <UsersRound aria-hidden="true" className="size-4" />
                  {players[0]}–{players[1]}
                </span>
              )}
              {playtime && (
                <span className="bg-surface-strong text-muted inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-bold">
                  <Clock3 aria-hidden="true" className="size-4" />
                  {playtime[0]}–{playtime[1]} min
                </span>
              )}
              {game.complexityWeight != null && (
                <ComplexityBadge
                  value={game.complexityWeight}
                  locale={locale}
                />
              )}
              {game.bggRating != null && (
                <span className="bg-accent-soft text-accent inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-bold">
                  <Star
                    aria-hidden="true"
                    className="size-4"
                    fill="currentColor"
                  />
                  BGG{" "}
                  {formatNumber(game.bggRating, locale, {
                    maximumFractionDigits: 1,
                  })}
                </span>
              )}
            </div>

            <section className="border-line mt-9 border-t pt-8">
              <h2 className="text-2xl font-black tracking-[-0.03em]">
                {m.game.detailsTitle}
              </h2>
              <p className="text-muted mt-4 text-base leading-8 text-pretty sm:text-lg">
                {game.description ??
                  "No description is currently available from the source."}
              </p>
            </section>

            <div className="border-line mt-8 grid gap-6 border-t pt-8 sm:grid-cols-2">
              <section>
                <h2 className="font-black">{m.game.categories}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {game.categories.map((item) => (
                    <li key={item.bggId}>
                      <Link
                        href={
                          `${localizedPath(locale, "/discover")}?category=${encodeURIComponent(item.name)}` as never
                        }
                        className="border-line bg-surface text-muted hover:border-brand hover:bg-brand-soft hover:text-ink focus-visible:outline-brand inline-flex min-h-10 items-center rounded-full border px-3 text-sm font-semibold focus-visible:outline-3"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h2 className="font-black">{m.game.mechanics}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {game.mechanics.map((item) => (
                    <li key={item.bggId}>
                      <Link
                        href={
                          `${localizedPath(locale, "/discover")}?mechanic=${encodeURIComponent(item.name)}` as never
                        }
                        className="border-line bg-surface text-muted hover:border-brand hover:bg-brand-soft hover:text-ink focus-visible:outline-brand inline-flex min-h-10 items-center rounded-full border px-3 text-sm font-semibold focus-visible:outline-3"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="border-line bg-surface mt-8 rounded-2xl border px-4 py-3">
              <p className="text-muted text-xs font-bold">
                {m.common.dataSource.bgg}
              </p>
              <BggAttribution locale={locale} bggId={game.bggId} />
            </div>
          </div>

          <div className="lg:sticky lg:top-24">
            <GameActions locale={locale} gameId={game.bggId} />
            <Link
              href={
                `${localizedPath(locale, "/plays/new")}?game=${game.bggId}` as never
              }
              className="bg-ink text-canvas hover:bg-brand-hover focus-visible:outline-brand mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-2xl px-5 font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              {m.game.logPlay}
            </Link>
          </div>
        </div>
      </main>
    </MemberShell>
  );
}
