import {
  Clock3,
  ExternalLink,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import Link from "next/link";

import { BggAttribution } from "@/components/bgg-attribution";
import { Avatar } from "@/components/avatar";
import { GameCover } from "@/components/game-cover";
import { ShareProfile } from "@/components/share-profile";
import { ProfileSafetyActions } from "@/components/profile-safety-actions";
import { formatDate, formatDuration, formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { getDemoGame } from "@/modules/demo/data";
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
  const canonicalUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}${localizedPath(locale, `/u/${profile.username}`)}`;
  const playStyleLabel = profile.playStyle
    ? {
        casual: m.onboarding.playStyleCasual,
        competitive: m.onboarding.playStyleCompetitive,
        cooperative: m.onboarding.playStyleCooperative,
        mixed: m.onboarding.playStyleMixed,
        unspecified: m.onboarding.playStyleUnspecified,
      }[profile.playStyle]
    : undefined;

  return (
    <div>
      {preview && (
        <div
          className="border-brand/20 bg-brand-soft text-brand-ink border-b px-4 py-3 text-center text-sm font-bold"
          role="status"
        >
          {m.profile.previewBanner}
        </div>
      )}
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <header className="border-line bg-surface rounded-[2rem] border p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <Avatar
              displayName={profile.displayName}
              url={profile.avatarUrl}
              className="size-20 text-2xl sm:size-24"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h1 className="text-4xl font-black tracking-[-0.055em] text-balance sm:text-5xl">
                    {profile.displayName}
                  </h1>
                  <p className="text-muted mt-1 font-semibold">
                    @{profile.username}
                  </p>
                </div>
                <ShareProfile
                  locale={locale}
                  url={canonicalUrl}
                  title={`${profile.displayName} · MeepleMate`}
                />
              </div>
              <p className="text-muted mt-5 max-w-2xl text-base leading-8 text-pretty sm:text-lg">
                {profile.bio}
              </p>
              <div className="text-muted mt-5 flex flex-wrap gap-2 text-sm font-bold">
                {profile.area && (
                  <span className="bg-surface-strong inline-flex min-h-10 items-center gap-2 rounded-full px-3.5">
                    <MapPin aria-hidden="true" className="size-4" />
                    {profile.area}
                  </span>
                )}
                {profile.preferredPlayers && (
                  <span className="bg-surface-strong inline-flex min-h-10 items-center gap-2 rounded-full px-3.5">
                    <UsersRound aria-hidden="true" className="size-4" />
                    {profile.preferredPlayers[0]}–{profile.preferredPlayers[1]}
                  </span>
                )}
                {profile.preferredDuration && (
                  <span className="bg-surface-strong inline-flex min-h-10 items-center gap-2 rounded-full px-3.5">
                    <Clock3 aria-hidden="true" className="size-4" />
                    {profile.preferredDuration[0]}–
                    {profile.preferredDuration[1]}{" "}
                    min
                  </span>
                )}
                {profile.openToInvites && (
                  <span className="bg-brand-soft text-brand-ink inline-flex min-h-10 items-center gap-2 rounded-full px-3.5">
                    <HeartHandshake aria-hidden="true" className="size-4" />
                    {m.profile.openToInvites}
                  </span>
                )}
                {playStyleLabel && (
                  <span className="bg-surface-strong inline-flex min-h-10 items-center gap-2 rounded-full px-3.5">
                    {playStyleLabel}
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem]">
          <div>
            <section>
              <h2 className="text-2xl font-black tracking-[-0.035em]">
                {m.profile.pinnedGames}
              </h2>
              {profile.games.length > 0 ? (
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {profile.games.slice(0, 6).map((summary) => {
                    const game =
                      getDemoGame(summary.bggId) ??
                      ({ title: summary.title, year: summary.year } as const);
                    return (
                      <article
                        key={summary.bggId}
                        className="border-line bg-surface rounded-2xl border p-2.5 shadow-xs"
                      >
                        <Link
                          href={localizedPath(
                            locale,
                            `/games/${summary.bggId}`,
                          )}
                          className="focus-visible:outline-brand block rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-2"
                          aria-label={`${m.common.actions.view}: ${summary.title}`}
                        >
                          <GameCover game={game} />
                        </Link>
                        <h3 className="mt-3 truncate px-1 font-black">
                          {summary.title}
                        </h3>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="bg-surface-strong text-muted mt-4 rounded-2xl p-4">
                  {m.profile.noFavorites}
                </p>
              )}
            </section>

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

          <aside className="grid content-start gap-5">
            {profile.publicStats && (
              <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
                <h2 className="font-black">{m.profile.stats}</h2>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <div className="bg-surface-strong rounded-2xl p-3">
                    <dt className="text-muted text-xs font-bold">
                      {m.dashboard.totalPlays}
                    </dt>
                    <dd className="mt-1 text-2xl font-black tabular-nums">
                      {formatNumber(profile.publicStats.totalSessions, locale)}
                    </dd>
                  </div>
                  <div className="bg-surface-strong rounded-2xl p-3">
                    <dt className="text-muted text-xs font-bold">
                      {m.dashboard.uniqueGames}
                    </dt>
                    <dd className="mt-1 text-2xl font-black tabular-nums">
                      {formatNumber(profile.publicStats.uniqueGames, locale)}
                    </dd>
                  </div>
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
            {profile.contactLinks.length > 0 && (
              <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
                <h2 className="font-black">{m.profile.contact}</h2>
                <div className="mt-3 grid gap-2">
                  {profile.contactLinks.map((contact) => (
                    <a
                      key={`${contact.label}:${contact.url}`}
                      href={contact.url}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-surface-strong text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 font-bold focus-visible:outline-3"
                    >
                      <span className="truncate">{contact.label}</span>
                      <ExternalLink
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                    </a>
                  ))}
                </div>
              </section>
            )}
            <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
              <h2 className="font-black">{m.profile.preferredStyle}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {[...profile.favoriteMechanics, ...profile.favoriteCategories]
                  .slice(0, 8)
                  .map((item) => (
                    <span
                      key={item}
                      className="bg-brand-soft text-brand-ink rounded-full px-3 py-1.5 text-xs font-bold"
                    >
                      {item}
                    </span>
                  ))}
              </div>
            </section>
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
            <BggAttribution locale={locale} compact />
            <ProfileSafetyActions locale={locale} username={profile.username} />
          </aside>
        </div>
      </div>
    </div>
  );
}
