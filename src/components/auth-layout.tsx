import { BookHeart, Gamepad2, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";

export function AuthLayout({
  locale,
  intent = "sign-in",
  children,
}: {
  locale: Locale;
  intent?: "sign-in" | "sign-up";
  children: ReactNode;
}) {
  const m = getMessages(locale);
  const signingUp = intent === "sign-up";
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
      <header className="border-line border-b">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Brand locale={locale} />
        </div>
      </header>
      <main
        id="main-content"
        className="mx-auto grid min-h-[calc(100dvh-4.25rem)] w-full max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(25rem,.86fr)] lg:gap-10 lg:px-8 lg:py-7"
      >
        <section
          className={cn(
            "bg-ink text-canvas shadow-card relative hidden h-full overflow-hidden rounded-[2.5rem] p-10 lg:flex lg:flex-col",
            signingUp ? "min-h-[52rem]" : "min-h-[42rem]",
          )}
        >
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
        <div
          className={cn(
            "border-line bg-surface shadow-card flex w-full max-w-lg flex-col justify-center justify-self-center rounded-[2rem] border p-6 sm:p-8",
            signingUp ? "lg:min-h-[52rem]" : "lg:min-h-[42rem]",
          )}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
