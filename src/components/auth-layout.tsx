import { BookHeart, Gamepad2, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { SiteHeader } from "@/components/site-header";
import { getMessages, type Locale } from "@/i18n";
import { isPhase3PresentationEnabled } from "@/lib/feature-flags";
import { cn } from "@/lib/utils";

export function AuthLayout({
  locale,
  children,
  staticFallback = false,
}: {
  locale: Locale;
  children: ReactNode;
  staticFallback?: boolean;
}) {
  if (!isPhase3PresentationEnabled()) {
    return (
      <LegacyAuthLayout locale={locale} staticFallback={staticFallback}>
        {children}
      </LegacyAuthLayout>
    );
  }

  const m = getMessages(locale);
  const benefits = [
    {
      icon: Gamepad2,
      title: m.auth.asideFinderTitle,
      description: m.auth.asideFinderDescription,
      className: "bg-brand text-white",
    },
    {
      icon: BookHeart,
      title: m.auth.asideLibraryTitle,
      description: m.auth.asideLibraryDescription,
      className: "bg-canvas text-ink",
    },
    {
      icon: ShieldCheck,
      title: m.auth.asidePrivacyTitle,
      description: m.auth.asidePrivacyDescription,
      className: "bg-accent-soft text-accent",
    },
  ];

  return (
    <div className="min-h-dvh">
      <SiteHeader locale={locale} staticFallback={staticFallback} />
      <main
        id="main-content"
        className="mx-auto grid min-h-[calc(100dvh-4.25rem)] w-full max-w-7xl items-stretch gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(25rem,.86fr)] lg:gap-10 lg:px-8 lg:py-7"
      >
        <section className="bg-ink text-canvas shadow-card relative hidden h-[42rem] min-h-[42rem] self-start overflow-hidden rounded-[2.5rem] p-10 lg:flex lg:flex-col">
          <span
            aria-hidden="true"
            className="bg-brand/40 absolute -top-24 -right-20 size-80 rounded-full blur-3xl"
          />
          <span
            aria-hidden="true"
            className="bg-accent/30 absolute -bottom-28 -left-16 size-80 rounded-full blur-3xl"
          />
          <div className="relative">
            <p className="text-brand-soft text-xs font-black tracking-[0.14em] uppercase">
              {m.auth.asideEyebrow}
            </p>
            <h2 className="mt-4 max-w-lg text-4xl font-black tracking-[-0.06em] text-balance xl:text-5xl">
              {m.auth.asideTitle}
            </h2>
            <p className="text-canvas/70 mt-5 max-w-lg text-lg leading-8 text-pretty">
              {m.auth.asideDescription}
            </p>
          </div>
          <div className="relative mt-auto grid gap-3 pt-10">
            {benefits.map(({ icon: Icon, title, description, className }) => (
              <div
                key={title}
                className="border-canvas/15 bg-canvas/8 flex items-start gap-4 rounded-2xl border p-4 backdrop-blur"
              >
                <span
                  className={cn(
                    "grid size-11 shrink-0 place-items-center rounded-xl",
                    className,
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-black">{title}</p>
                  <p className="text-canvas/65 mt-1 text-sm leading-6">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <div className="border-line bg-surface shadow-card flex w-full max-w-lg flex-col justify-center justify-self-center rounded-[2rem] border p-6 sm:p-8 lg:min-h-[42rem]">
          {children}
        </div>
      </main>
    </div>
  );
}

function LegacyAuthLayout({
  locale,
  children,
  staticFallback,
}: {
  locale: Locale;
  children: ReactNode;
  staticFallback: boolean;
}) {
  return (
    <div className="min-h-dvh">
      <SiteHeader locale={locale} staticFallback={staticFallback} />
      <main
        id="main-content"
        className="mx-auto grid min-h-[calc(100dvh-4.25rem)] w-full max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.08fr_.92fr] lg:px-8"
      >
        <section className="bg-ink text-canvas shadow-card relative hidden min-h-[38rem] overflow-hidden rounded-[2.5rem] p-10 lg:flex lg:flex-col lg:justify-between">
          <span
            aria-hidden="true"
            className="bg-brand/40 absolute -top-24 -right-20 size-80 rounded-full blur-3xl"
          />
          <span
            aria-hidden="true"
            className="bg-accent/30 absolute -bottom-28 -left-16 size-80 rounded-full blur-3xl"
          />
          <div className="relative">
            <p className="text-accent-soft inline-flex items-center gap-2 text-sm font-black tracking-[0.14em] uppercase">
              <Sparkles aria-hidden="true" className="size-4" />
              Your board game identity
            </p>
            <h2 className="mt-5 max-w-lg text-5xl font-black tracking-[-0.06em] text-balance">
              Turn the games you love into a profile worth sharing.
            </h2>
            <p className="text-canvas/70 mt-5 max-w-lg text-lg leading-8 text-pretty">
              Save favorites, remember every play, and help people understand
              what belongs on your table.
            </p>
          </div>
          <div className="relative grid gap-3">
            <div className="border-canvas/15 bg-canvas/8 flex items-center gap-4 rounded-2xl border p-4 backdrop-blur">
              <span className="bg-brand grid size-11 place-items-center rounded-xl text-white">
                <Gamepad2 aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="font-black">One link, your whole game taste</p>
                <p className="text-canvas/65 mt-0.5 text-sm">
                  Favorite games, play style, and public stats together.
                </p>
              </div>
            </div>
            <div className="border-canvas/15 bg-canvas/8 flex items-center gap-4 rounded-2xl border p-4 backdrop-blur">
              <span className="bg-accent-soft text-accent grid size-11 place-items-center rounded-xl">
                <ShieldCheck aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="font-black">Private until you publish</p>
                <p className="text-canvas/65 mt-0.5 text-sm">
                  Preview exactly what visitors will see.
                </p>
              </div>
            </div>
          </div>
        </section>
        <div className="border-line bg-surface shadow-card w-full max-w-md justify-self-center rounded-[2rem] border p-6 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
