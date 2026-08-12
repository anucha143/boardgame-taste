import { ArrowLeft, Clock3, Star, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";

import { BggAttribution } from "@/components/bgg-attribution";
import { CatalogFreshness } from "@/components/catalog-freshness";
import { CatalogHydrationRefresh } from "@/components/catalog-hydration-refresh";
import { ComplexityBadge } from "@/components/complexity-badge";
import { GameCover } from "@/components/game-cover";
import { GameViewTracker } from "@/components/game-view-tracker";
import { JsonLd } from "@/components/json-ld";
import { MemberShell } from "@/components/member-shell";
import { getMessages, isLocale, localizedPath, type Locale } from "@/i18n";
import { formatNumber } from "@/i18n/format";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import {
  absoluteUrl,
  buildPublicMetadata,
  summarizeForSearch,
} from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin.server";
import {
  BggGameNotFoundError,
  getCatalogErrorTelemetry,
} from "@/modules/catalog/errors";
import { fulfillCatalogHydrationDemand } from "@/modules/catalog/hydration-queue.server";
import {
  getActiveCatalogIndexGame,
  type CatalogIndexGame,
} from "@/modules/catalog/index-item.server";
import { isCatalogFeatureEnabled } from "@/modules/catalog/rollout.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";

import { GameActions } from "./game-actions";

export const maxDuration = 60;

const loadGame = cache(async (bggId: number) => {
  const startedAt = performance.now();
  const requestId =
    (await headers()).get("x-request-id") ?? crypto.randomUUID();
  try {
    const service = getCatalogService();
    if (env.APP_DATA_MODE === "supabase") {
      const admin = createAdminClient();
      if (!admin) throw new Error("Catalog storage is unavailable.");
      if (!isCatalogFeatureEnabled("catalog_demand_hydration")) {
        const result = await service.getGame({ bggId });
        logger.info("catalog.game.completed", {
          requestId,
          route: "/[locale]/games/[bggId]",
          durationMs: Math.round(performance.now() - startedAt),
          cache: result.cache,
        });
        return { status: "ready" as const, result };
      }
      const cached = await service.getCachedGame({ bggId });
      if (!cached) {
        const game = await getActiveCatalogIndexGame(admin, bggId);
        if (!game) throw new BggGameNotFoundError();
        scheduleDetailHydration(admin, bggId, requestId);
        logger.info("catalog.game.hydration_pending", {
          requestId,
          route: "/[locale]/games/[bggId]",
          durationMs: Math.round(performance.now() - startedAt),
        });
        return { status: "hydrating" as const, game };
      }
      if (cached.cache === "stale") {
        scheduleDetailHydration(admin, bggId, requestId);
      }
      logger.info("catalog.game.completed", {
        requestId,
        route: "/[locale]/games/[bggId]",
        durationMs: Math.round(performance.now() - startedAt),
        cache: cached.cache,
      });
      return { status: "ready" as const, result: cached };
    }

    const result = await service.getGame({ bggId });
    logger.info("catalog.game.completed", {
      requestId,
      route: "/[locale]/games/[bggId]",
      durationMs: Math.round(performance.now() - startedAt),
      cache: result.cache,
    });
    return { status: "ready" as const, result };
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

function scheduleDetailHydration(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  bggId: number,
  requestId: string,
) {
  after(async () => {
    try {
      await fulfillCatalogHydrationDemand({
        admin,
        service: getCatalogService(),
        bggIds: [bggId],
        source: "detail_open",
      });
    } catch (error) {
      logger.warn("catalog.game.background_hydration_failed", {
        requestId,
        code: error instanceof Error ? error.name : "unknown",
      });
    }
  });
}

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
    const view = await loadGame(bggId);
    const title =
      view.status === "ready"
        ? view.result.data.primaryName
        : view.game.primaryName;
    const description = summarizeForSearch(
      view.status === "ready" ? view.result.data.description : undefined,
    );
    const game = view.status === "ready" ? view.result.data : null;
    return buildPublicMetadata({
      title,
      description:
        description ??
        `View ${title} game information and find more board games on BoardgameTaste.`,
      path: `/${locale}/games/${bggId}`,
      images: game?.imageUrl ? [{ url: game.imageUrl, alt: title }] : undefined,
    });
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

  let catalogView;
  try {
    catalogView = await loadGame(bggId);
  } catch (error) {
    if (error instanceof BggGameNotFoundError) notFound();
    throw error;
  }
  if (catalogView.status === "hydrating") {
    return <PendingGameDetailPage locale={locale} game={catalogView.game} />;
  }
  const catalogResult = catalogView.result;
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

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Game",
    name: game.primaryName,
    url: absoluteUrl(`/${locale}/games/${game.bggId}`),
    ...(game.description
      ? { description: summarizeForSearch(game.description) }
      : {}),
    ...(game.imageUrl ? { image: game.imageUrl } : {}),
    ...(game.yearPublished
      ? { datePublished: String(game.yearPublished) }
      : {}),
    ...(game.categories.length > 0
      ? { genre: game.categories.map((item) => item.name) }
      : {}),
    ...(players
      ? {
          numberOfPlayers: {
            "@type": "QuantitativeValue",
            minValue: players[0],
            maxValue: players[1],
          },
        }
      : {}),
    sameAs: `https://boardgamegeek.com/boardgame/${game.bggId}`,
  };

  return (
    <MemberShell locale={locale}>
      <JsonLd data={structuredData} />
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

function PendingGameDetailPage({
  locale,
  game,
}: {
  locale: Locale;
  game: CatalogIndexGame;
}) {
  const m = getMessages(locale);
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
            game={{ title: game.primaryName }}
            priorityTitle
            className="mx-auto w-full max-w-sm lg:sticky lg:top-24"
          />

          <div className="min-w-0">
            <p className="text-brand text-sm font-bold">
              {m.game.catalogEntry}
              {game.gameRank
                ? ` Â· ${m.game.bggRank.replace("{rank}", String(game.gameRank))}`
                : ""}
            </p>
            <h1 className="mt-2 text-5xl font-black tracking-[-0.06em] text-balance sm:text-6xl">
              {game.primaryName}
            </h1>
            <CatalogHydrationRefresh
              bggId={game.bggId}
              pendingMessage={m.game.hydrationPending}
              delayedMessage={m.game.hydrationDelayed}
            />
            {game.averageRating !== null && (
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="bg-accent-soft text-accent inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-bold">
                  <Star
                    aria-hidden="true"
                    className="size-4"
                    fill="currentColor"
                  />
                  BGG{" "}
                  {formatNumber(game.averageRating, locale, {
                    maximumFractionDigits: 1,
                  })}
                </span>
              </div>
            )}

            <section className="border-line mt-9 border-t pt-8">
              <h2 className="text-2xl font-black tracking-[-0.03em]">
                {m.game.detailsTitle}
              </h2>
              <p className="text-muted mt-4 text-base leading-8 text-pretty sm:text-lg">
                {m.game.hydrationPartial}
              </p>
            </section>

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
