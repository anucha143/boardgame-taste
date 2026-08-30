import {
  ArrowRight,
  BookHeart,
  Check,
  Clock3,
  Compass,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

import { BggAttribution } from "@/components/bgg-attribution";
import { GameCover } from "@/components/game-cover";
import { SiteHeader } from "@/components/site-header";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { DEMO_GAMES } from "@/modules/demo/data";

export const legacyLandingCopy = {
  metaTitle: "A home for your board game life",
  metaDescription:
    "Build your player profile, remember every play, and discover games that fit you.",
  eyebrow: "Made for board game players",
  title: "Show what you love to play",
  subtitle:
    "Keep your favorite games, play history, and preferences together in a profile you control.",
  primaryCta: "Create your profile",
  secondaryCta: "Explore games",
  benefitsTitle: "Less admin, more play",
  identityTitle: "Your player identity",
  identityDescription:
    "Share your play style and favorite games with one simple link.",
  libraryTitle: "Games you care about",
  libraryDescription:
    "Keep favorites, games you own, and games you want to play in one place.",
  privacyTitle: "Private until you decide",
  privacyDescription:
    "Preview exactly what others will see before you publish or share.",
  footerNote:
    "Independent, non-commercial, and built with respect for your privacy.",
} as const;

export function LandingLegacyPresentation({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const featured = DEMO_GAMES[2]!;
  const benefits = [
    {
      icon: HeartHandshake,
      title: legacyLandingCopy.identityTitle,
      description: legacyLandingCopy.identityDescription,
    },
    {
      icon: BookHeart,
      title: legacyLandingCopy.libraryTitle,
      description: legacyLandingCopy.libraryDescription,
    },
    {
      icon: Clock3,
      title: m.landing.historyTitle,
      description: m.landing.historyDescription,
    },
    {
      icon: Sparkles,
      title: m.landing.discoveryTitle,
      description: m.landing.discoveryDescription,
    },
  ];

  return (
    <>
      <SiteHeader
        locale={locale}
        staticFallback={process.env.STATIC_SHELL_BUILD === "1"}
      />
      <main id="main-content">
        <section className="border-line relative overflow-hidden border-b">
          <div className="border-brand/8 pointer-events-none absolute top-20 left-[6%] size-40 rounded-full border-[28px]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 sm:py-22 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)] lg:px-8 lg:py-28">
            <div className="max-w-3xl">
              <p className="border-brand/20 bg-brand-soft text-brand-ink mb-5 inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm font-bold">
                {legacyLandingCopy.eyebrow}
              </p>
              <h1 className="text-display max-w-4xl text-[2.7rem] font-black sm:text-[clamp(4rem,8vw,6.6rem)]">
                {legacyLandingCopy.title}
              </h1>
              <p className="text-muted mt-7 max-w-2xl text-base leading-7 text-pretty sm:text-xl sm:leading-9">
                {legacyLandingCopy.subtitle}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={localizedPath(locale, "/auth/sign-up")}
                  className="bg-brand hover:bg-brand-hover hover:shadow-card focus-visible:outline-brand inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl px-6 text-base font-bold text-white shadow-sm transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-3 motion-reduce:transform-none"
                >
                  {legacyLandingCopy.primaryCta}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </Link>
                <Link
                  href={localizedPath(locale, "/discover")}
                  className="border-strong bg-surface text-ink hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl border px-6 text-base font-bold shadow-xs transition-colors focus-visible:outline-3 focus-visible:outline-offset-3"
                >
                  <Compass aria-hidden="true" className="size-5" />
                  {legacyLandingCopy.secondaryCta}
                </Link>
              </div>
              <ul className="text-muted mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold">
                {[legacyLandingCopy.privacyTitle, m.brand.nonCommercial].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check aria-hidden="true" className="text-brand size-4" />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-lg min-w-0 lg:ml-auto">
              <div className="border-line bg-surface shadow-card absolute top-14 -left-5 hidden rounded-2xl border px-4 py-3 sm:block">
                <p className="text-muted text-xs font-semibold">
                  {m.dashboard.totalPlays}
                </p>
                <p className="mt-0.5 text-2xl font-black tabular-nums">28</p>
              </div>
              <div className="border-line bg-surface shadow-card rounded-[2rem] border p-4 sm:p-6">
                <div className="border-line flex items-center gap-3 border-b pb-4">
                  <span className="bg-accent-soft text-accent grid size-11 place-items-center rounded-full text-sm font-black">
                    AN
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">Anya · @anya-plays</p>
                    <p className="text-muted truncate text-sm">
                      Bangkok · 2–4 players
                    </p>
                  </div>
                  <span className="bg-brand-soft text-brand-ink ml-auto rounded-full px-2.5 py-1 text-xs font-bold">
                    {m.common.visibility.public}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-[7.5rem_minmax(0,1fr)] gap-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
                  <GameCover game={featured} preferThumbnail />
                  <div className="flex min-w-0 flex-col py-1">
                    <p className="text-brand text-xs font-bold uppercase">
                      {m.profile.favoriteGames}
                    </p>
                    <h2 className="mt-2 text-2xl leading-tight font-black tracking-[-0.04em] [overflow-wrap:anywhere]">
                      {featured.title}
                    </h2>
                    <p className="text-muted mt-2 text-sm leading-6">
                      {m.recommendations.reasonMechanic.replace(
                        "{mechanic}",
                        "Tile Placement",
                      )}
                    </p>
                    <div className="text-muted mt-auto flex items-center gap-2 pt-4 text-xs font-semibold">
                      <Sparkles
                        aria-hidden="true"
                        className="text-accent size-4"
                      />
                      {m.recommendations.whyRecommended}
                    </div>
                  </div>
                </div>
                <div className="bg-surface-strong mt-5 flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
                  <p className="text-muted text-sm font-semibold">
                    {legacyLandingCopy.privacyDescription}
                  </p>
                  <ShieldCheck
                    aria-hidden="true"
                    className="text-brand size-6 shrink-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-brand text-sm font-black uppercase">
              {legacyLandingCopy.benefitsTitle}
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-[-0.045em] text-balance sm:text-5xl">
              Everything you need to get back to the table sooner
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="border-line bg-surface hover:shadow-card rounded-3xl border p-6 shadow-xs transition-transform hover:-translate-y-1 motion-reduce:transform-none"
              >
                <span
                  className={`grid size-12 place-items-center rounded-2xl ${
                    index % 2 === 0
                      ? "bg-brand-soft text-brand"
                      : "bg-accent-soft text-accent"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-5 text-xl font-black tracking-[-0.025em]">
                  {title}
                </h3>
                <p className="text-muted mt-2 leading-7 text-pretty">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-line bg-ink text-canvas border-y">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-18 sm:px-6 sm:py-24 lg:grid-cols-[.8fr_1.2fr] lg:px-8">
            <div>
              <p className="text-sm font-black text-[#8ed7c5] uppercase">
                {m.landing.howItWorksTitle}
              </p>
              <h2 className="mt-3 text-4xl font-black tracking-[-0.05em] text-balance sm:text-5xl">
                Start small. Your profile gets more useful every time you play.
              </h2>
            </div>
            <ol className="grid gap-3">
              {[
                m.landing.stepProfile,
                m.landing.stepGames,
                m.landing.stepDiscover,
              ].map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-4 rounded-2xl border border-white/14 bg-white/6 p-5"
                >
                  <span className="text-ink grid size-9 shrink-0 place-items-center rounded-full bg-[#8ed7c5] font-black">
                    {index + 1}
                  </span>
                  <p className="pt-1 text-lg leading-7 font-semibold">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-18 text-center sm:px-6 sm:py-24">
          <span className="bg-brand-soft text-brand mx-auto grid size-14 place-items-center rounded-2xl">
            <ShieldCheck aria-hidden="true" className="size-7" />
          </span>
          <h2 className="mt-6 text-4xl font-black tracking-[-0.05em] text-balance sm:text-5xl">
            {legacyLandingCopy.privacyTitle}
          </h2>
          <p className="text-muted mx-auto mt-4 max-w-2xl text-lg leading-8 text-pretty">
            {legacyLandingCopy.privacyDescription}
          </p>
          <Link
            href={localizedPath(locale, "/auth/sign-up")}
            className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-8 inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl px-6 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-3"
          >
            {legacyLandingCopy.primaryCta}
            <ArrowRight aria-hidden="true" className="size-5" />
          </Link>
        </section>
      </main>

      <footer className="border-line bg-surface border-t">
        <div className="text-muted mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 text-sm sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <p>{legacyLandingCopy.footerNote}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              className="hover:text-ink min-h-11 content-center"
              href={localizedPath(locale, "/privacy")}
            >
              {m.legal.privacy}
            </Link>
            <Link
              className="hover:text-ink min-h-11 content-center"
              href={localizedPath(locale, "/community-guidelines")}
            >
              {m.legal.communityGuidelines}
            </Link>
            <BggAttribution locale={locale} compact />
          </div>
        </div>
      </footer>
    </>
  );
}
