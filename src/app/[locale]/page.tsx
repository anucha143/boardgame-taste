import {
  ArrowRight,
  BookHeart,
  Check,
  Clock3,
  Compass,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BggAttribution } from "@/components/bgg-attribution";
import { GameCover } from "@/components/game-cover";
import { JsonLd } from "@/components/json-ld";
import { SiteHeader } from "@/components/site-header";
import { getMessages, isLocale, localizedPath } from "@/i18n";
import { absoluteUrl, buildPublicMetadata } from "@/lib/seo";
import { DEMO_GAMES } from "@/modules/demo/data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const messages = getMessages(locale);
  return buildPublicMetadata({
    title: messages.landing.metaTitle,
    description: messages.landing.metaDescription,
    path: `/${locale}`,
  });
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
  const homeUrl = absoluteUrl(`/${locale}`);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${homeUrl}#organization`,
        name: m.brand.productName,
        url: homeUrl,
        logo: absoluteUrl("/icon.svg"),
        description: m.landing.metaDescription,
      },
      {
        "@type": "WebSite",
        "@id": `${homeUrl}#website`,
        name: m.brand.productName,
        url: homeUrl,
        description: m.landing.metaDescription,
        publisher: { "@id": `${homeUrl}#organization` },
        inLanguage: "en",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${absoluteUrl(`/${locale}/discover`)}?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebApplication",
        name: m.brand.productName,
        url: homeUrl,
        applicationCategory: "EntertainmentApplication",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Search board games by player count, play time, and complexity",
          "Save a board game collection and wish list",
          "Log board game plays",
          "Create a shareable player profile",
        ],
      },
    ],
  };

  const benefits = [
    {
      icon: Search,
      title: m.landing.identityTitle,
      description: m.landing.identityDescription,
    },
    {
      icon: BookHeart,
      title: m.landing.libraryTitle,
      description: m.landing.libraryDescription,
    },
    {
      icon: ShieldCheck,
      title: m.landing.privacyTitle,
      description: m.landing.privacyDescription,
    },
  ];

  return (
    <>
      <JsonLd data={structuredData} />
      <SiteHeader locale={locale} />
      <main id="main-content">
        <section className="border-line relative overflow-hidden border-b">
          <div className="border-brand/8 pointer-events-none absolute top-20 left-[6%] size-40 rounded-full border-[28px]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 sm:py-22 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)] lg:px-8 lg:py-28">
            <div className="max-w-3xl">
              <p className="border-brand/20 bg-brand-soft text-brand-ink mb-5 inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm font-bold">
                {m.landing.eyebrow}
              </p>
              <h1 className="text-display max-w-4xl text-[2.7rem] font-black sm:text-[clamp(3.75rem,7.5vw,6.2rem)]">
                {m.landing.title}
              </h1>
              <p className="text-muted mt-7 max-w-2xl text-base leading-7 text-pretty sm:text-xl sm:leading-9">
                {m.landing.subtitle}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={localizedPath(locale, "/discover")}
                  className="bg-brand hover:bg-brand-hover hover:shadow-card focus-visible:outline-brand inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl px-6 text-base font-bold text-white shadow-sm transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-3 motion-reduce:transform-none"
                >
                  <Compass aria-hidden="true" className="size-5" />
                  {m.landing.secondaryCta}
                </Link>
                <Link
                  href={localizedPath(locale, "/auth/sign-up")}
                  className="border-strong bg-surface text-ink hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl border px-6 text-base font-bold shadow-xs transition-colors focus-visible:outline-3 focus-visible:outline-offset-3"
                >
                  {m.landing.primaryCta}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </Link>
              </div>
              <ul className="text-muted mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold">
                {[
                  m.landing.catalogProof,
                  m.landing.freeProof,
                  m.landing.noAdsProof,
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check aria-hidden="true" className="text-brand size-4" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-lg min-w-0 lg:ml-auto">
              <div className="border-line bg-surface shadow-card rounded-[2rem] border p-4 sm:p-6">
                <div className="border-line flex items-start justify-between gap-3 border-b pb-4">
                  <div>
                    <p className="text-brand text-xs font-black tracking-[0.08em] uppercase">
                      {m.landing.previewLabel}
                    </p>
                    <h2 className="mt-1 text-xl font-black tracking-[-0.03em]">
                      {m.landing.previewTitle}
                    </h2>
                  </div>
                  <SlidersHorizontal
                    aria-hidden="true"
                    className="text-brand size-5"
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["4 players", "30–60 min", "Medium weight"].map((filter) => (
                    <span
                      key={filter}
                      className="border-brand/20 bg-brand-soft text-brand-ink rounded-full border px-3 py-1.5 text-xs font-bold"
                    >
                      {filter}
                    </span>
                  ))}
                </div>
                <div className="mt-5 grid grid-cols-[7.5rem_minmax(0,1fr)] gap-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
                  <GameCover game={featured} />
                  <div className="flex min-w-0 flex-col py-1">
                    <p className="text-brand text-xs font-bold uppercase">
                      {m.landing.previewMatch}
                    </p>
                    <h2 className="mt-2 text-2xl leading-tight font-black tracking-[-0.04em] [overflow-wrap:anywhere]">
                      {featured.title}
                    </h2>
                    <p className="text-muted mt-2 text-sm leading-6">
                      {m.landing.previewWhyDescription}
                    </p>
                    <div className="text-muted mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 aria-hidden="true" className="size-3.5" />
                        30–45 min
                      </span>
                      <span>BGG 7.9</span>
                    </div>
                  </div>
                </div>
                <div className="bg-surface-strong mt-5 rounded-2xl px-4 py-3">
                  <p className="font-bold">{m.landing.previewWhyTitle}</p>
                  <p className="text-muted mt-1 text-sm leading-6">
                    {featured.description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-brand text-sm font-black uppercase">
              {m.landing.benefitsTitle}
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-[-0.045em] text-balance sm:text-5xl">
              {m.landing.benefitsHeading}
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {benefits.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="border-line bg-surface rounded-3xl border p-6 shadow-xs"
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

          <div className="bg-ink text-canvas mt-14 flex flex-col items-start justify-between gap-6 rounded-[2rem] px-6 py-8 sm:flex-row sm:items-center sm:px-9">
            <div>
              <h2 className="text-2xl font-black tracking-[-0.035em] sm:text-3xl">
                {m.landing.finalTitle}
              </h2>
              <p className="text-canvas/70 mt-2 max-w-2xl leading-7">
                {m.landing.finalDescription}
              </p>
            </div>
            <Link
              href={localizedPath(locale, "/discover")}
              className="bg-brand hover:bg-brand-hover focus-visible:outline-canvas inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-3"
            >
              {m.landing.secondaryCta}
              <ArrowRight aria-hidden="true" className="size-5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-line bg-surface border-t">
        <div className="text-muted mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 text-sm sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <p>{m.landing.footerNote}</p>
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
