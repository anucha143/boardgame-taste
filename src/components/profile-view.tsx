import { getSettingsMessages } from "@/i18n/messages/settings";
import {
  Clock3,
  Gamepad2,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trophy,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Avatar } from "@/components/avatar";
import { BggAttribution } from "@/components/bgg-attribution";
import { GameCover } from "@/components/game-cover";
import { ProfileEmptyShelf, SharedTaste } from "@/components/profile-extras";
import { ProfileSafetyActions } from "@/components/profile-safety-actions";
import { ShareProfile } from "@/components/share-profile";
import { formatDate, formatDuration, formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { getDemoGame } from "@/modules/demo/data";
import type { ProfilePlayStyle } from "@/modules/demo/types";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";

export function ProfileView({
  locale,
  profile,
  preview = false,
}: {
  locale: Locale;
  profile: PublicProfileProjection;
  preview?: boolean;
}) {
  const m = getMessages(locale);
  const settingsMessages = getSettingsMessages(locale);
  const canonicalUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}${localizedPath(locale, `/u/${profile.username}`)}`;
  const playStyleLabels: Record<ProfilePlayStyle, string> = {
    casual: m.onboarding.playStyleCasual,
    competitive: m.onboarding.playStyleCompetitive,
    cooperative: m.onboarding.playStyleCooperative,
    strategic: m.onboarding.playStyleStrategic,
    social: m.onboarding.playStyleSocial,
    solo: m.onboarding.playStyleSolo,
    thematic: m.onboarding.playStyleThematic,
    party: m.onboarding.playStyleParty,
  };
  const topMechanics = profile.favoriteMechanics.slice(0, 3);
  const otherInterests = [
    ...new Set([
      ...profile.favoriteMechanics.slice(3),
      ...profile.favoriteCategories,
    ]),
  ].slice(0, 10);

  return (
    <div>
      {preview && (
        <div
          className="border-brand/20 bg-brand-soft text-brand-ink border-b px-4 py-3 text-center text-sm font-bold"
          role="status"
        >
          {profile.visibility === "private"
            ? m.profile.privateOwnerPreviewBanner
            : m.profile.previewBanner}
        </div>
      )}

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <header className="border-line bg-surface shadow-card overflow-hidden rounded-[2.25rem] border">
          <div className="bg-ink relative h-56 overflow-hidden sm:h-64">
            <span
              aria-hidden="true"
              className="bg-brand/45 absolute -top-28 left-[10%] size-80 rounded-full blur-3xl"
            />
            <span
              aria-hidden="true"
              className="bg-accent/35 absolute -right-16 -bottom-36 size-80 rounded-full blur-3xl"
            />
            <div className="text-canvas/75 absolute top-6 left-6 flex items-center gap-2 text-xs font-black tracking-[0.16em] uppercase sm:top-8 sm:left-8">
              <Sparkles
                aria-hidden="true"
                className="text-accent-soft size-4"
              />
              Board game taste profile
            </div>
            <div
              aria-hidden="true"
              className="absolute right-6 bottom-7 flex items-end -space-x-5 sm:right-12 sm:bottom-6 sm:-space-x-8"
            >
              {profile.games.slice(0, 3).map((game, index) => (
                <GameCover
                  key={game.bggId}
                  game={{
                    title: game.title,
                    year: game.year,
                    thumbnailUrl: game.thumbnailUrl,
                  }}
                  className={`w-20 border-white/30 shadow-2xl sm:w-32 ${
                    index === 0
                      ? "-rotate-12"
                      : index === 2
                        ? "rotate-12"
                        : "relative z-10 -translate-y-3"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative px-5 pb-7 sm:px-8 sm:pb-8">
            <div className="-mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar
                  displayName={profile.displayName}
                  url={profile.avatarUrl}
                  className="border-surface size-24 border-4 text-3xl shadow-xl sm:size-28"
                />
                <div className="min-w-0 sm:pt-16">
                  <h1 className="text-4xl font-black tracking-[-0.055em] text-balance sm:text-5xl">
                    {profile.displayName}
                  </h1>
                  <p className="text-muted mt-1 font-semibold">
                    @{profile.username}
                  </p>
                </div>
              </div>
              <div className="sm:pt-16">
                {profile.visibility === "private" && !preview ? (
                  <Link
                    href={localizedPath(locale, "/settings?section=privacy")}
                    className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3"
                  >
                    <Settings2 aria-hidden="true" className="size-4" />
                    {settingsMessages.privacy}
                  </Link>
                ) : (
                  <ShareProfile
                    locale={locale}
                    url={canonicalUrl}
                    profile={profile}
                  />
                )}
              </div>
            </div>

            {profile.bio && (
              <p className="text-muted mt-5 max-w-3xl text-base leading-8 text-pretty sm:text-lg">
                {profile.bio}
              </p>
            )}
            <div className="text-muted mt-5 flex flex-wrap gap-2 text-sm font-bold">
              {profile.preferredPlayers && (
                <ProfilePill icon={UsersRound}>
                  {profile.preferredPlayers[0]}–{profile.preferredPlayers[1]}{" "}
                  players
                </ProfilePill>
              )}
              {profile.preferredDuration && (
                <ProfilePill icon={Clock3}>
                  {profile.preferredDuration[0]}–{profile.preferredDuration[1]}{" "}
                  min
                </ProfilePill>
              )}
            </div>
          </div>
        </header>

        <SharedTaste profile={profile} />
        <div
          className={
            profile.games.length || profile.recentPlays.length
              ? "mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]"
              : "mt-6 grid gap-6"
          }
        >
          <div>
            {[
              {
                title: m.profile.pinnedGames,
                games: profile.games.filter((game) => game.pinned),
              },
              {
                title: "Shared games",
                games: profile.games.filter((game) => !game.pinned),
              },
            ].map((shelf) =>
              shelf.title === "Shared games" && !shelf.games.length ? null : (
                <section key={shelf.title} className="mb-8">
                  <div className="flex items-center gap-3">
                    <span className="bg-accent-soft text-accent grid size-10 place-items-center rounded-xl">
                      <Trophy aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <p className="text-muted text-xs font-black tracking-[0.13em] uppercase">
                        Taste shelf
                      </p>
                      <h2 className="text-2xl font-black tracking-[-0.035em]">
                        {shelf.title}
                      </h2>
                    </div>
                  </div>

                  {shelf.games.length > 0 ? (
                    <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {shelf.games.map((summary, index) => {
                        const fallback = getDemoGame(summary.bggId);
                        return (
                          <article
                            key={summary.bggId}
                            className={`group border-line bg-surface hover:shadow-card relative rounded-3xl border p-2.5 shadow-xs motion-safe:transition-[transform,box-shadow] motion-safe:hover:-translate-y-1 ${index === 0 && summary.pinned ? "bg-brand-soft/30 col-span-2 sm:row-span-2" : ""}`}
                          >
                            <span className="bg-ink text-canvas absolute top-4 left-4 z-10 grid size-8 place-items-center rounded-full text-xs font-black shadow-md">
                              {index + 1}
                            </span>
                            {index === 0 && summary.pinned && (
                              <p className="text-brand mb-3 pt-2 pl-12 text-xs font-black tracking-widest uppercase">
                                Shelf spotlight
                              </p>
                            )}
                            <Link
                              href={localizedPath(
                                locale,
                                `/games/${summary.bggId}`,
                              )}
                              className="focus-visible:outline-brand block rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-2"
                              aria-label={`${m.common.actions.view}: ${summary.title}`}
                            >
                              <GameCover
                                game={{
                                  title: summary.title,
                                  year: summary.year,
                                  thumbnailUrl: summary.thumbnailUrl,
                                  ...(fallback
                                    ? {
                                        players: fallback.players,
                                        cover: fallback.cover,
                                      }
                                    : {}),
                                }}
                              />
                            </Link>
                            <h3 className="mt-3 truncate px-1 text-lg font-black">
                              {summary.title}
                            </h3>
                            <p className="text-muted px-1 pb-1 text-xs font-semibold">
                              {summary.year ?? "BoardGameGeek"}
                            </p>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <ProfileEmptyShelf
                      locale={locale}
                      username={profile.username}
                    />
                  )}
                </section>
              ),
            )}

            {profile.recentPlays.length > 0 && (
              <section className="mt-10">
                <h2 className="text-2xl font-black tracking-[-0.035em]">
                  {m.profile.recentPlays}
                </h2>
                <div className="mt-4 grid gap-2">
                  {profile.recentPlays.map((play) => (
                    <div
                      key={play.id}
                      className="border-line bg-surface flex items-center justify-between gap-4 rounded-2xl border px-4 py-3"
                    >
                      <Link
                        href={localizedPath(locale, `/games/${play.gameId}`)}
                        className="hover:text-brand focus-visible:outline-brand min-h-11 content-center font-bold focus-visible:outline-3"
                      >
                        {play.gameTitle}
                      </Link>
                      <time
                        className="text-muted shrink-0 text-sm font-semibold"
                        dateTime={play.playedOn}
                      >
                        {formatDate(play.playedOn, locale)}
                      </time>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside
            className={
              profile.games.length || profile.recentPlays.length
                ? "grid content-start items-start gap-5"
                : "grid content-start items-start gap-5 sm:grid-cols-2 lg:grid-cols-3"
            }
          >
            {profile.playStyles && profile.playStyles.length > 0 && (
              <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
                <div className="flex items-center gap-2">
                  <Sparkles aria-hidden="true" className="text-brand size-5" />
                  <h2 className="font-black">{m.profile.topPlayStyles}</h2>
                </div>
                <ol className="mt-3 grid gap-2">
                  {profile.playStyles.slice(0, 3).map((style, index) => (
                    <li
                      key={style}
                      className="bg-brand-soft text-brand-ink flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-black"
                    >
                      <span className="bg-brand grid size-6 shrink-0 place-items-center rounded-full text-xs text-white">
                        {index + 1}
                      </span>
                      {playStyleLabels[style]}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {profile.publicStats && (
              <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
                <h2 className="font-black">{m.profile.stats}</h2>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <Stat
                    label={m.dashboard.totalPlays}
                    value={formatNumber(
                      profile.publicStats.totalSessions,
                      locale,
                    )}
                  />
                  <Stat
                    label={m.dashboard.uniqueGames}
                    value={formatNumber(
                      profile.publicStats.uniqueGames,
                      locale,
                    )}
                  />
                </dl>
                {profile.publicStats.durationRecordedSessions > 0 && (
                  <p className="text-muted mt-3 text-sm leading-6">
                    {m.dashboard.totalTime}:{" "}
                    {formatDuration(
                      profile.publicStats.totalDurationMinutes,
                      locale,
                    )}
                    . {m.dashboard.durationCaveat}
                  </p>
                )}
              </section>
            )}

            {(topMechanics.length > 0 || otherInterests.length > 0) && (
              <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
                <div className="flex items-center gap-2">
                  <Gamepad2 aria-hidden="true" className="text-brand size-5" />
                  <h2 className="font-black">{m.profile.gameInterests}</h2>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {topMechanics.length > 0 && (
                    <ol
                      aria-label="Top mechanics"
                      className="flex flex-wrap gap-2"
                    >
                      {topMechanics.map((mechanic, index) => (
                        <li
                          key={mechanic}
                          className="bg-brand-soft text-brand-ink inline-flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-xs font-black"
                        >
                          <span className="bg-brand grid size-5 place-items-center rounded-full text-white">
                            {index + 1}
                          </span>
                          {mechanic}
                        </li>
                      ))}
                    </ol>
                  )}
                  {otherInterests.map((item) => (
                    <span
                      key={item}
                      className="bg-brand-soft text-brand-ink rounded-full px-3 py-1.5 text-xs font-bold"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="text-brand mt-0.5 size-5 shrink-0"
                />
                <div>
                  <h2 className="font-black">{m.landing.privacyTitle}</h2>
                  <p className="text-muted mt-1 text-sm leading-6">
                    {m.legal.publicDataWarning}
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
        <footer className="border-line mt-6 flex flex-col items-start justify-between gap-4 border-t pt-5 sm:flex-row">
          <BggAttribution locale={locale} compact />
          <ProfileSafetyActions
            locale={locale}
            username={profile.username}
            ownerOnly={profile.visibility === "private"}
          />
        </footer>
      </div>
    </div>
  );
}

function ProfilePill({
  icon: Icon,
  children,
}: {
  icon?: typeof Clock3;
  children: ReactNode;
}) {
  return (
    <span className="bg-surface-strong inline-flex min-h-10 items-center gap-2 rounded-full px-3.5">
      {Icon && <Icon aria-hidden="true" className="size-4" />}
      {children}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-strong rounded-2xl p-3">
      <dt className="text-muted text-xs font-bold">{label}</dt>
      <dd className="mt-1 text-2xl font-black tabular-nums">{value}</dd>
    </div>
  );
}
