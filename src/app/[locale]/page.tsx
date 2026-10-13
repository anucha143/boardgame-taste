import { publicPageMetadata } from "@/lib/seo";
import {
  ArrowRight,
  BookHeart,
  Check,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BggAttribution } from "@/components/bgg-attribution";
import { LandingActions } from "@/components/landing-actions";
import {
  LandingLegacyPresentation,
  legacyLandingCopy,
} from "@/components/landing-legacy-presentation";
import { LandingPreviewCarousel } from "@/components/landing-preview-carousel";
import { SiteHeader } from "@/components/site-header";
import { getMessages, isLocale, localizedPath } from "@/i18n";
import { isPhase3PresentationEnabled } from "@/lib/feature-flags";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const messages = getMessages(locale);
  const copy = isPhase3PresentationEnabled()
    ? messages.landing
    : legacyLandingCopy;
  return {
    ...publicPageMetadata({
      locale,
      path: "",
      title: copy.metaTitle,
      description: copy.metaDescription,
    }),
    // The locale layout template does not apply to a page in the same segment.
    title: { absolute: `${copy.metaTitle} · ${messages.brand.productName}` },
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

  if (!isPhase3PresentationEnabled()) {
    return <LandingLegacyPresentation locale={locale} />;
  }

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
      <SiteHeader
        locale={locale}
        staticFallback={process.env.STATIC_SHELL_BUILD === "1"}
      />
      <main id="main-content">
        <section className="border-line relative overflow-hidden border-b">
          <div className="border-brand/8 pointer-events-none absolute top-20 left-[6%] size-40 rounded-full border-[28px]" />
          <div className="relative mx-auto grid max-w-7xl items-start gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:px-8 lg:py-24">
            <div className="max-w-3xl">
              <p className="border-brand/20 bg-brand-soft text-brand-ink mb-5 inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm font-bold">
                {m.landing.eyebrow}
              </p>
              <h1 className="text-display max-w-3xl text-[2.7rem] font-black sm:text-[clamp(3.7rem,6.1vw,5.35rem)]">
                {m.landing.title}
              </h1>
              <p className="text-muted mt-7 max-w-2xl text-base leading-7 text-pretty sm:text-xl sm:leading-9">
                {m.landing.subtitle}
              </p>
              <div id="landing-actions-static-root">
                <LandingActions
                  locale={locale}
                  staticFallback={process.env.STATIC_SHELL_BUILD === "1"}
                />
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

            <div
              id="landing-preview-static-root"
              className="relative mx-auto w-full max-w-xl min-w-0 lg:ml-auto"
            >
              <LandingPreviewCarousel />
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

      <div
        id="landing-static-client-root"
        data-locale={locale}
        hidden
        aria-hidden="true"
      />
    </>
  );
}
