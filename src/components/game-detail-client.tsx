"use client";

import {
  ArrowLeft,
  Clock3,
  LoaderCircle,
  Star,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { BggAttribution } from "@/components/bgg-attribution";
import { CatalogFreshness } from "@/components/catalog-freshness";
import { ComplexityBadge } from "@/components/complexity-badge";
import { GameCover } from "@/components/game-cover";
import { GameViewTracker } from "@/components/game-view-tracker";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { formatNumber } from "@/i18n/format";
import { useClientPageMetadata } from "@/lib/client-page-metadata";
import type { CatalogGameDetail } from "@/modules/catalog/dto";
import { GameActions } from "@/app/[locale]/games/[bggId]/game-actions";

type ReadyGame = {
  status: "ready";
  game: CatalogGameDetail;
  cache: "fresh" | "stale";
  fetchedAt: string;
};

type PendingGame = {
  status: "pending";
  game: {
    bggId: number;
    primaryName: string;
    gameRank: number | null;
    averageRating: number | null;
  };
};

type GameState =
  | { status: "loading" }
  | ReadyGame
  | PendingGame
  | { status: "not-found" }
  | { status: "error" };

const retryDelays = [1_500, 2_500, 4_000, 6_000, 9_000] as const;

export function GameDetailClient({
  locale,
  bggId,
}: {
  locale: Locale;
  bggId: number;
}) {
  const [state, setState] = useState<GameState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load(attempt = 0) {
      try {
        const response = await fetch(`/api/catalog/games/${bggId}`, {
          cache: "no-store",
          headers: { accept: "application/json" },
        });
        if (cancelled) return;
        if (response.status === 404) {
          setState({ status: "not-found" });
          return;
        }
        const payload = (await response.json().catch(() => null)) as {
          data?: CatalogGameDetail & {
            gameRank?: number | null;
            averageRating?: number | null;
          };
          cache?: "fresh" | "stale" | "expired";
          fetchedAt?: string;
          status?: string;
        } | null;
        if (response.ok && response.status !== 202 && payload?.data) {
          setState({
            status: "ready",
            game: payload.data,
            cache: payload.cache === "fresh" ? "fresh" : "stale",
            fetchedAt: payload.fetchedAt ?? new Date().toISOString(),
          });
          return;
        }
        if (response.status === 202 && payload?.data) {
          setState({
            status: "pending",
            game: {
              bggId,
              primaryName: payload.data.primaryName,
              gameRank: payload.data.gameRank ?? null,
              averageRating: payload.data.averageRating ?? null,
            },
          });
          const delay = retryDelays[attempt];
          if (delay !== undefined) {
            timer = setTimeout(() => void load(attempt + 1), delay);
          }
          return;
        }
        setState({ status: "error" });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [bggId]);

  useClientPageMetadata({
    path: `/${locale}/games/${bggId}`,
    title:
      state.status === "ready" || state.status === "pending"
        ? state.game.primaryName
        : state.status === "not-found"
          ? getMessages(locale).common.states.empty
          : undefined,
    description:
      state.status === "ready"
        ? (state.game.description ?? undefined)
        : undefined,
    index: state.status !== "not-found",
  });

  if (state.status === "loading") {
    return (
      <div className="mx-auto grid min-h-[24rem] max-w-7xl place-items-center px-4">
        <p
          className="text-muted flex items-center gap-3 font-bold"
          role="status"
        >
          <LoaderCircle
            className="size-5 motion-safe:animate-spin"
            aria-hidden="true"
          />
          {getMessages(locale).common.states.loading}
        </p>
      </div>
    );
  }
  if (state.status === "not-found" || state.status === "error") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black">
          {state.status === "not-found"
            ? getMessages(locale).common.states.empty
            : getMessages(locale).common.states.error}
        </h1>
        <Link
          href={localizedPath(locale, "/discover")}
          className="bg-brand mt-6 inline-flex min-h-11 items-center rounded-xl px-4 font-bold text-white"
        >
          {getMessages(locale).game.backToResults}
        </Link>
      </div>
    );
  }
  return state.status === "pending" ? (
    <PendingDetail locale={locale} game={state.game} />
  ) : (
    <ReadyDetail locale={locale} view={state} />
  );
}

function BackLink({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  return (
    <Link
      href={localizedPath(locale, "/discover")}
      className="text-muted hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-bold focus-visible:outline-3"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {m.game.backToResults}
    </Link>
  );
}

function GameAside({ locale, gameId }: { locale: Locale; gameId: number }) {
  const m = getMessages(locale);
  return (
    <div className="lg:sticky lg:top-24">
      <GameActions locale={locale} gameId={gameId} />
      <Link
        href={`${localizedPath(locale, "/plays/new")}?game=${gameId}` as never}
        className="bg-ink text-canvas hover:bg-brand-hover focus-visible:outline-brand mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-2xl px-5 font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        {m.game.logPlay}
      </Link>
    </div>
  );
}

function PendingDetail({
  locale,
  game,
}: {
  locale: Locale;
  game: PendingGame["game"];
}) {
  const m = getMessages(locale);
  return (
    <main
      id="main-content"
      className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8"
    >
      <GameViewTracker gameId={game.bggId} />
      <BackLink locale={locale} />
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
              ? ` · ${m.game.bggRank.replace("{rank}", String(game.gameRank))}`
              : ""}
          </p>
          <h1 className="mt-2 text-5xl font-black tracking-[-0.06em] text-balance sm:text-6xl">
            {game.primaryName}
          </h1>
          <p
            className="bg-brand-soft text-brand-ink mt-5 flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold"
            role="status"
          >
            <LoaderCircle
              aria-hidden="true"
              className="size-5 motion-safe:animate-spin"
            />
            {m.game.hydrationPending}
          </p>
          {game.averageRating !== null && (
            <span className="bg-accent-soft text-accent mt-5 inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-bold">
              <Star aria-hidden="true" className="size-4" fill="currentColor" />
              BGG{" "}
              {formatNumber(game.averageRating, locale, {
                maximumFractionDigits: 1,
              })}
            </span>
          )}
          <div className="mt-6 lg:hidden">
            <GameAside locale={locale} gameId={game.bggId} />
          </div>
          <section className="border-line mt-9 border-t pt-8">
            <h2 className="text-2xl font-black tracking-[-0.03em]">
              {m.game.detailsTitle}
            </h2>
            <p className="text-muted mt-4 text-base leading-8 sm:text-lg">
              {m.game.hydrationPartial}
            </p>
          </section>
          <div className="border-line bg-surface mt-8 rounded-2xl border px-4 py-3">
            <BggAttribution locale={locale} bggId={game.bggId} />
          </div>
        </div>
        <div className="hidden lg:block">
          <GameAside locale={locale} gameId={game.bggId} />
        </div>
      </div>
    </main>
  );
}

function ReadyDetail({ locale, view }: { locale: Locale; view: ReadyGame }) {
  const { game } = view;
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
    <main
      id="main-content"
      className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8"
    >
      <GameViewTracker gameId={game.bggId} />
      <BackLink locale={locale} />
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
              cache={view.cache}
              fetchedAt={view.fetchedAt}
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
              <ComplexityBadge value={game.complexityWeight} locale={locale} />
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
          <div className="mt-6 lg:hidden">
            <GameAside locale={locale} gameId={game.bggId} />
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
            {(
              [
                [m.game.categories, "category", game.categories],
                [m.game.mechanics, "mechanic", game.mechanics],
              ] as const
            ).map(([title, parameter, items]) => (
              <section key={parameter}>
                <h2 className="font-black">{title}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {items.map((item) => (
                    <li key={item.bggId}>
                      <Link
                        href={
                          `${localizedPath(locale, "/discover")}?${parameter}=${encodeURIComponent(item.name)}` as never
                        }
                        className="border-line bg-surface text-muted hover:border-brand hover:bg-brand-soft hover:text-ink focus-visible:outline-brand inline-flex min-h-10 items-center rounded-full border px-3 text-sm font-semibold focus-visible:outline-3"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <div className="border-line bg-surface mt-8 rounded-2xl border px-4 py-3">
            <BggAttribution locale={locale} bggId={game.bggId} />
          </div>
        </div>
        <div className="hidden lg:block">
          <GameAside locale={locale} gameId={game.bggId} />
        </div>
      </div>
    </main>
  );
}
