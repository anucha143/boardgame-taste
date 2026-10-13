"use client";

import {
  BookOpen,
  CalendarDays,
  Clock3,
  Dices,
  Gauge,
  Heart,
  Layers3,
  Plus,
  Share2,
  Sparkles,
  UsersRound,
} from "lucide-react";
import Link from "next/link";

import { GameCard } from "@/components/game-card";
import { GameCover } from "@/components/game-cover";
import { MotionReveal, MotionStagger } from "@/components/motion-reveal";
import { PlayRow } from "@/components/play-row";
import { RecommendationCard } from "@/components/recommendation-card";
import { SectionHeading } from "@/components/section-heading";
import { StatCard } from "@/components/stat-card";
import { formatDuration, formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import type { DisplayGame } from "@/modules/catalog/use-catalog-games";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import { usePersonalizedRecommendations } from "@/modules/recommendations/use-personalized-recommendations";

export function HomeClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { library, plays, profile } = useDemoStore();
  const catalog = useCatalogGames([
    ...library.map((entry) => entry.gameId),
    ...plays.map((play) => play.gameId),
  ]);
  const uniqueGames = new Set(plays.map((play) => play.gameId)).size;
  const totalMinutes = plays.reduce(
    (total, play) => total + (play.durationMinutes ?? 0),
    0,
  );
  const monthParts = new Intl.DateTimeFormat("en", {
    timeZone: profile.timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const currentMonth = `${monthParts.find((part) => part.type === "year")?.value}-${monthParts.find((part) => part.type === "month")?.value}`;
  const thisMonth = plays.filter((play) =>
    play.playedOn.startsWith(currentMonth),
  ).length;
  const recommendations = usePersonalizedRecommendations(3);
  const favoriteGames = library
    .filter((entry) => entry.statuses.includes("favorite"))
    .map((entry) => catalog.get(entry.gameId))
    .filter((game): game is DisplayGame => game !== undefined);
  const wantToPlay = library
    .filter((entry) => entry.statuses.includes("wantToPlay"))
    .map((entry) => catalog.get(entry.gameId))
    .filter((game): game is DisplayGame => game !== undefined)
    .slice(0, 3);
  const recentGames = uniqueById(
    plays
      .map((play) => catalog.get(play.gameId))
      .filter((game): game is DisplayGame => game !== undefined),
  );
  const heroGames = uniqueById([
    ...favoriteGames,
    ...recentGames,
    ...wantToPlay,
  ]).slice(0, 3);
  const favoriteMechanics = mergeTasteValues(
    profile.favoriteMechanics,
    favoriteGames.flatMap((game) => game.mechanics ?? []),
  ).slice(0, 6);
  const favoriteCategories = mergeTasteValues(
    profile.favoriteCategories,
    favoriteGames.flatMap((game) => game.categories ?? []),
  ).slice(0, 5);
  const complexityLabel = `${profile.preferredComplexity[0]}–${profile.preferredComplexity[1]} / 5`;

  return (
    <main
      id="main-content"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-11 lg:px-8"
    >
      <MotionReveal className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="bg-ink text-canvas relative isolate overflow-hidden rounded-[2.25rem] px-5 py-7 shadow-xl sm:px-8 sm:py-9 lg:grid lg:min-h-[25rem] lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:gap-8 lg:px-10">
          <span
            aria-hidden="true"
            className="bg-brand/50 absolute -top-36 -left-20 -z-10 size-96 rounded-full blur-3xl"
          />
          <span
            aria-hidden="true"
            className="bg-accent/40 absolute -right-28 -bottom-40 -z-10 size-96 rounded-full blur-3xl"
          />
          <div className="relative z-10">
            <p className="text-accent-soft flex items-center gap-2 text-xs font-black tracking-[0.14em] uppercase">
              <Sparkles aria-hidden="true" className="size-4" />
              {m.dashboard.greeting.replace("{name}", profile.displayName)}
            </p>
            <h1 className="mt-4 max-w-2xl text-4xl leading-[0.98] font-black tracking-[-0.06em] text-balance sm:text-5xl">
              Your game taste, all in one place.
            </h1>
            <p className="text-canvas/72 mt-5 max-w-xl text-base leading-7 text-pretty sm:text-lg">
              See what reaches your table, the mechanics you return to, and what
              might become your next favorite.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={localizedPath(locale, "/plays/new")}
                className="bg-brand hover:bg-brand-hover focus-visible:outline-canvas inline-flex min-h-12 items-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
              >
                <Plus aria-hidden="true" className="size-4" />
                {m.dashboard.logPlay}
              </Link>
              <Link
                href={localizedPath(locale, "/profile")}
                className="border-canvas/20 bg-canvas/8 hover:bg-canvas/14 focus-visible:outline-canvas inline-flex min-h-12 items-center gap-2 rounded-xl border px-5 font-bold focus-visible:outline-3"
              >
                <Share2 aria-hidden="true" className="size-4" />
                {m.dashboard.viewProfile}
              </Link>
            </div>
          </div>

          <div className="relative mt-9 min-h-64 lg:mt-0 lg:min-h-[21rem]">
            {heroGames.length > 0 ? (
              <div
                className="absolute inset-0 mx-auto max-w-md"
                aria-label="Games that shape your profile"
              >
                {heroGames.map((game, index) => (
                  <Link
                    key={game.bggId}
                    href={localizedPath(locale, `/games/${game.bggId}`)}
                    className={`focus-visible:outline-accent-soft absolute top-1/2 left-1/2 block w-[44%] max-w-48 -translate-x-1/2 -translate-y-1/2 rounded-[1.1rem] hover:z-20 focus-visible:z-20 focus-visible:outline-3 motion-safe:transition-transform motion-safe:hover:scale-105 ${
                      index === 0
                        ? "z-10 -ml-16 -rotate-8"
                        : index === 2
                          ? "ml-16 rotate-8"
                          : "z-20 -mt-4"
                    }`}
                    aria-label={`${m.common.actions.view}: ${game.title}`}
                  >
                    <GameCover
                      game={game}
                      className="border-canvas/20 shadow-2xl"
                      priorityTitle
                    />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="border-canvas/20 bg-canvas/8 absolute inset-0 grid place-items-center rounded-3xl border border-dashed p-6 text-center">
                <div>
                  <Dices
                    aria-hidden="true"
                    className="text-accent-soft mx-auto size-10"
                  />
                  <p className="mt-3 font-black">{m.dashboard.noDataTitle}</p>
                  <Link
                    href={localizedPath(locale, "/discover")}
                    className="text-accent-soft mt-3 inline-flex min-h-11 items-center font-bold underline underline-offset-4"
                  >
                    {m.dashboard.noDataCta}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
        <aside className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <section className="bg-accent-soft border-line flex flex-col items-start rounded-[2rem] border p-6">
            <span className="bg-surface/70 mb-5 grid size-12 place-items-center rounded-2xl">
              <Dices aria-hidden="true" className="size-6" />
            </span>
            <p className="text-xs font-black tracking-widest uppercase">
              Make room for a game
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight">
              What hits the table tonight?
            </h2>
            <p className="mt-3 text-sm leading-6">
              Choose for your group, narrow down your saved games, and keep a
              shortlist for tonight.
            </p>
            <Link
              href={localizedPath(locale, "/library#tonight")}
              className="bg-ink text-canvas focus-visible:outline-brand mt-5 inline-flex min-h-12 items-center rounded-xl px-4 font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              Choose tonight&apos;s game
            </Link>
          </section>
          <section className="border-line bg-surface flex flex-col justify-center rounded-[2rem] border p-6">
            <p className="text-brand text-xs font-black tracking-widest uppercase">
              Your collection
            </p>
            <p className="mt-2 text-4xl font-black tabular-nums">
              {formatNumber(library.length, locale)}{" "}
              <span className="text-muted text-sm font-semibold">
                saved games
              </span>
            </p>
            <Link
              href={localizedPath(locale, "/library")}
              className="text-brand focus-visible:outline-brand mt-2 inline-flex min-h-11 items-center font-bold underline underline-offset-4 focus-visible:outline-3"
            >
              Visit your shelf
            </Link>
          </section>
        </aside>
      </MotionReveal>

      <MotionStagger className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={m.dashboard.totalPlays}
          value={formatNumber(plays.length, locale)}
          icon={Dices}
        />
        <StatCard
          label={m.dashboard.uniqueGames}
          value={formatNumber(uniqueGames, locale)}
          icon={BookOpen}
        />
        <StatCard
          label={m.dashboard.thisMonth}
          value={formatNumber(thisMonth, locale)}
          icon={CalendarDays}
        />
        <StatCard
          label={m.dashboard.totalTime}
          value={formatDuration(totalMinutes, locale)}
          icon={Clock3}
          hint={m.dashboard.durationCaveat}
        />
      </MotionStagger>

      <MotionReveal className="mt-12">
        <section>
          <div>
            <p className="text-brand text-xs font-black tracking-[0.13em] uppercase">
              Your taste profile
            </p>
            <h2 className="mt-1 text-3xl font-black tracking-[-0.045em]">
              What feels right at your table
            </h2>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <TasteCard
              icon={Layers3}
              eyebrow="Favorite mechanics"
              title={favoriteMechanics[0] ?? "Still discovering"}
              values={favoriteMechanics.slice(1)}
              empty="Favorite a few games to reveal the systems you enjoy."
            />
            <TasteCard
              icon={Gauge}
              eyebrow="Comfortable complexity"
              title={complexityLabel}
              values={["BGG community weight", "Adjustable in settings"]}
              empty=""
              accent
            />
            <TasteCard
              icon={UsersRound}
              eyebrow="Your usual game night"
              title={`${profile.preferredPlayers[0]}–${profile.preferredPlayers[1]} players`}
              values={[
                `${profile.preferredDuration[0]}–${profile.preferredDuration[1]} min`,
                ...favoriteCategories.slice(0, 2),
              ]}
              empty=""
            />
          </div>
        </section>
      </MotionReveal>

      {favoriteGames.length > 0 && (
        <MotionReveal className="mt-12">
          <section>
            <SectionHeading
              title="Games you love"
              href={localizedPath(locale, "/library?status=favorite")}
              linkLabel={m.dashboard.libraryCta}
            />
            <MotionStagger className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {favoriteGames.slice(0, 4).map((game) => (
                <GameCard key={game.bggId} locale={locale} game={game} />
              ))}
            </MotionStagger>
          </section>
        </MotionReveal>
      )}

      <div className="mt-12 grid gap-12 xl:grid-cols-[1.08fr_.92fr]">
        <MotionReveal>
          <section>
            <SectionHeading
              title={m.dashboard.recommendationsTitle}
              href={localizedPath(locale, "/recommendations")}
              linkLabel={m.dashboard.recommendationsAll}
            />
            <div className="mt-5 grid gap-4">
              {recommendations.map((recommendation) => (
                <RecommendationCard
                  key={recommendation.gameId}
                  locale={locale}
                  recommendation={recommendation}
                />
              ))}
            </div>
          </section>
        </MotionReveal>

        <MotionReveal delay={0.06}>
          <section>
            <SectionHeading
              title={m.dashboard.recentPlaysTitle}
              href={localizedPath(locale, "/plays")}
              linkLabel={m.dashboard.recentPlaysAll}
            />
            <div className="mt-5 grid gap-3">
              {plays.length > 0 ? (
                plays
                  .slice(0, 4)
                  .map((play) => (
                    <PlayRow key={play.id} locale={locale} play={play} />
                  ))
              ) : (
                <div className="border-line bg-surface rounded-3xl border p-6">
                  <p className="font-black">{m.play.emptyTitle}</p>
                  <p className="text-muted mt-2 leading-6">
                    {m.play.emptyDescription}
                  </p>
                  <Link
                    href={localizedPath(locale, "/plays/new")}
                    className="text-brand mt-3 inline-flex min-h-11 items-center font-bold"
                  >
                    {m.play.emptyCta}
                  </Link>
                </div>
              )}
            </div>
          </section>
        </MotionReveal>
      </div>

      {wantToPlay.length > 0 && (
        <MotionReveal className="mt-12">
          <section>
            <SectionHeading
              title={m.dashboard.wantToPlayTitle}
              href={localizedPath(locale, "/library")}
              linkLabel={m.dashboard.libraryCta}
            />
            <MotionStagger className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {wantToPlay.map((game) => (
                <GameCard key={game.bggId} locale={locale} game={game} />
              ))}
            </MotionStagger>
          </section>
        </MotionReveal>
      )}
    </main>
  );
}

function TasteCard({
  icon: Icon,
  eyebrow,
  title,
  values,
  empty,
  accent = false,
}: {
  icon: typeof Heart;
  eyebrow: string;
  title: string;
  values: string[];
  empty: string;
  accent?: boolean;
}) {
  return (
    <article
      className={`border-line relative overflow-hidden rounded-3xl border p-5 shadow-xs ${
        accent ? "bg-brand text-white" : "bg-surface"
      }`}
    >
      <span
        className={`grid size-11 place-items-center rounded-2xl ${
          accent ? "bg-ink/20" : "bg-brand-soft text-brand"
        }`}
      >
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p
        className={`mt-5 text-xs font-black tracking-[0.1em] uppercase ${
          accent ? "text-white" : "text-muted"
        }`}
      >
        {eyebrow}
      </p>
      <h3 className="mt-1 text-2xl font-black tracking-[-0.035em] text-balance">
        {title}
      </h3>
      {values.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {values.map((value) => (
            <span
              key={value}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                accent ? "bg-ink/20 text-white" : "bg-surface-strong"
              }`}
            >
              {value}
            </span>
          ))}
        </div>
      ) : (
        empty && (
          <p
            className={`mt-3 text-sm leading-6 ${
              accent ? "text-white" : "text-muted"
            }`}
          >
            {empty}
          </p>
        )
      )}
    </article>
  );
}

function uniqueById(games: DisplayGame[]) {
  return [...new Map(games.map((game) => [game.bggId, game])).values()];
}

function mergeTasteValues(primary: string[], inferred: string[]) {
  const counts = new Map<string, number>();
  [...primary, ...inferred].forEach((value) => {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });
  return [...counts]
    .sort(
      ([left, leftCount], [right, rightCount]) =>
        rightCount - leftCount ||
        left.localeCompare(right, "en", { sensitivity: "base" }),
    )
    .map(([value]) => value);
}
