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
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BggAttribution } from "@/components/bgg-attribution";
import { GameCover } from "@/components/game-cover";
import { SiteHeader } from "@/components/site-header";
import { getMessages, isLocale, localizedPath } from "@/i18n";
import { DEMO_GAMES } from "@/modules/demo/data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const messages = getMessages(locale);
  return {
    title: messages.landing.metaTitle,
    description: messages.landing.metaDescription,
  };
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const m = getMessages(locale);
  const featured = DEMO_GAMES[2]!;

  const benefits = [
    {
      icon: HeartHandshake,
      title: m.landing.identityTitle,
      description: m.landing.identityDescription,
    },
    {
      icon: BookHeart,
      title: m.landing.libraryTitle,
      description: m.landing.libraryDescription,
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
      <SiteHeader locale={locale} />
      <main id="main-content">
        <section className="relative overflow-hidden border-b border-line">
          <div className="pointer-events-none absolute left-[6%] top-20 size-40 rounded-full border-[28px] border-brand/8" />
          <div className="pointer-events-none absolute -right-16 bottom-12 size-52 rotate-12 rounded-[3rem] border-[34px] border-accent/8" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 sm:py-22 lg:grid-cols-[1.08fr_.92fr] lg:px-8 lg:py-28">
            <div className="max-w-3xl">
              <p className="mb-5 inline-flex min-h-9 items-center rounded-full border border-brand/20 bg-brand-soft px-3.5 text-sm font-bold text-brand-ink">
                {m.landing.eyebrow}
              </p>
              <h1 className="text-display max-w-4xl text-[clamp(3.1rem,8vw,6.6rem)] font-black">
                {m.landing.title}
              </h1>
              <p className="mt-7 max-w-2xl text-pretty text-lg leading-8 text-muted sm:text-xl sm:leading-9">
                {m.landing.subtitle}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={localizedPath(locale, "/onboarding")}
                  className="inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-brand px-6 text-base font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-card focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-brand motion-reduce:transform-none"
                >
                  {m.landing.primaryCta}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </Link>
                <Link
                  href={localizedPath(locale, "/discover")}
                  className="inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl border border-strong bg-surface px-6 text-base font-bold text-ink shadow-xs transition-colors hover:border-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-brand"
                >
                  <Compass aria-hidden="true" className="size-5" />
                  {m.landing.secondaryCta}
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-muted">
                {[m.landing.privacyTitle, m.brand.nonCommercial].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check aria-hidden="true" className="size-4 text-brand" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-lg lg:ml-auto">
              <div className="absolute -left-5 top-14 hidden rounded-2xl border border-line bg-surface px-4 py-3 shadow-card sm:block">
                <p className="text-xs font-semibold text-muted">
                  {m.dashboard.totalPlays}
                </p>
                <p className="mt-0.5 text-2xl font-black tabular-nums">28</p>
              </div>
              <div className="rounded-[2rem] border border-line bg-surface p-4 shadow-card sm:p-6">
                <div className="flex items-center gap-3 border-b border-line pb-4">
                  <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-sm font-black text-accent">
                    AN
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">Anya · @anya-plays</p>
                    <p className="truncate text-sm text-muted">Bangkok · 2–4 players</p>
                  </div>
                  <span className="ml-auto rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand-ink">
                    {m.common.visibility.public}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-[7.5rem_1fr] gap-5 sm:grid-cols-[9rem_1fr]">
                  <GameCover game={featured} />
                  <div className="flex min-w-0 flex-col py-1">
                    <p className="text-xs font-bold uppercase text-brand">
                      {m.profile.favoriteGames}
                    </p>
                    <h2 className="mt-2 text-2xl font-black tracking-[-0.04em]">
                      {featured.title}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {m.recommendations.reasonMechanic.replace(
                        "{mechanic}",
                        "Tile Placement",
                      )}
                    </p>
                    <div className="mt-auto flex items-center gap-2 pt-4 text-xs font-semibold text-muted">
                      <Sparkles aria-hidden="true" className="size-4 text-accent" />
                      {m.recommendations.whyRecommended}
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-surface-strong px-4 py-3">
                  <p className="text-sm font-semibold text-muted">
                    {m.landing.privacyDescription}
                  </p>
                  <ShieldCheck
                    aria-hidden="true"
                    className="size-6 shrink-0 text-brand"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-black uppercase text-brand">
              {m.landing.benefitsTitle}
            </p>
            <h2 className="mt-3 text-balance text-3xl font-black tracking-[-0.045em] sm:text-5xl">
              {locale === "th"
                ? "ทุกอย่างที่ช่วยให้คุณกลับไปสนุกกับโต๊ะเกมได้เร็วขึ้น"
                : "Everything you need to get back to the table sooner"}
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="rounded-3xl border border-line bg-surface p-6 shadow-xs transition-transform hover:-translate-y-1 hover:shadow-card motion-reduce:transform-none"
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
                <p className="mt-2 text-pretty leading-7 text-muted">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-line bg-ink text-canvas">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-18 sm:px-6 sm:py-24 lg:grid-cols-[.8fr_1.2fr] lg:px-8">
            <div>
              <p className="text-sm font-black uppercase text-[#8ed7c5]">
                {m.landing.howItWorksTitle}
              </p>
              <h2 className="mt-3 text-balance text-4xl font-black tracking-[-0.05em] sm:text-5xl">
                {locale === "th"
                  ? "เริ่มเล็ก ๆ แล้วโปรไฟล์จะมีประโยชน์ขึ้นทุกครั้งที่เล่น"
                  : "Start small. Your profile gets more useful every time you play."}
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
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#8ed7c5] font-black text-ink">
                    {index + 1}
                  </span>
                  <p className="pt-1 text-lg font-semibold leading-7">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-18 text-center sm:px-6 sm:py-24">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand">
            <ShieldCheck aria-hidden="true" className="size-7" />
          </span>
          <h2 className="mt-6 text-balance text-4xl font-black tracking-[-0.05em] sm:text-5xl">
            {m.landing.privacyTitle}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg leading-8 text-muted">
            {m.landing.privacyDescription}
          </p>
          <Link
            href={localizedPath(locale, "/onboarding")}
            className="mt-8 inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-brand px-6 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-brand"
          >
            {m.landing.primaryCta}
            <ArrowRight aria-hidden="true" className="size-5" />
          </Link>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 text-sm text-muted sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <p>{m.landing.footerNote}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link className="min-h-11 content-center hover:text-ink" href={localizedPath(locale, "/privacy")}>
              {m.legal.privacy}
            </Link>
            <Link className="min-h-11 content-center hover:text-ink" href={localizedPath(locale, "/community-guidelines")}>
              {m.legal.communityGuidelines}
            </Link>
            <BggAttribution locale={locale} compact />
          </div>
        </div>
      </footer>
    </>
  );
}
