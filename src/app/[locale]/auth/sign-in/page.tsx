import type { Metadata } from "next";
import { Gamepad2, ShieldCheck, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";

import { Brand } from "@/components/brand";
import { getMessages, isLocale } from "@/i18n";
import { env } from "@/lib/env";

import { SignInForm } from "./sign-in-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).navigation.signIn, robots: { index: false } }
    : {};
}

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const requestedNext = query.next;
  const next =
    requestedNext?.startsWith(`/${locale}/`) && !requestedNext.startsWith("//")
      ? requestedNext
      : undefined;
  return (
    <div className="min-h-dvh">
      <header className="border-line border-b">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Brand locale={locale} />
        </div>
      </header>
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
          <SignInForm
            locale={locale}
            dataMode={env.APP_DATA_MODE}
            next={next}
            initialError={
              query.error === "expired_link" || query.error === "missing_code"
                ? getMessages(locale).auth.linkExpired
                : undefined
            }
          />
        </div>
      </main>
    </div>
  );
}
